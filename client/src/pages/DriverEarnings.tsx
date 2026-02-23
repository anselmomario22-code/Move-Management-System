import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, DollarSign, Clock, Wallet, TrendingUp, ExternalLink, AlertCircle, Percent } from "lucide-react";
import { Link, useLocation } from "wouter";
import { formatShortDate } from "@/lib/date-format";
import type { MoveWithDetails } from "@shared/schema";
import { formatCurrency, getUserCurrencyCode } from "@/lib/currency";
import { useTranslation } from "@/lib/i18n";

interface EarningsData {
  totalEarnings: number;
  pendingEarnings: number;
  withdrawnEarnings: number;
  completedMoves: MoveWithDetails[];
  commissionPercentage: number;
}

export default function DriverEarnings() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();

  const { data: earnings, isLoading: earningsLoading } = useQuery<EarningsData>({
    queryKey: ['/api/profiles/earnings'],
    enabled: !!profile,
    refetchInterval: 15000,
    staleTime: 5000,
  });

  if (profileLoading || earningsLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid sm:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const commissionPercent = earnings?.commissionPercentage ?? 80;
  const platformPercent = 100 - commissionPercent;

  const stats = [
    {
      title: t("earnings.totalEarnings"),
      value: formatCurrency(earnings?.totalEarnings || 0),
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: t("earnings.pending"),
      value: formatCurrency(earnings?.pendingEarnings || 0),
      icon: Clock,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: t("earnings.withdrawn"),
      value: formatCurrency(earnings?.withdrawnEarnings || 0),
      icon: Wallet,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}>
          <ArrowLeft className="w-5 h-5" />
          {t("common.backToHomePage")}
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">{t("earnings.title")}</h1>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className={`text-2xl font-bold ${stat.color}`}>
                      {stat.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <Icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm">
            <Percent className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">{t("earnings.yourCommission")}:</span>
            <Badge variant="secondary" className="font-semibold">{commissionPercent}%</Badge>
            <span className="text-muted-foreground">|</span>
            <span className="text-muted-foreground">{t("earnings.platformFee")}:</span>
            <Badge variant="outline" className="font-semibold">{platformPercent}%</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("earnings.recentMoves")}</CardTitle>
        </CardHeader>
        <CardContent>
          {earnings?.completedMoves && earnings.completedMoves.length > 0 ? (
            <div className="space-y-3">
              {earnings.completedMoves.map((move) => {
                const driverEarning = Math.round((move.price || 0) * (commissionPercent / 100));
                return (
                  <div key={move.id} className="p-3 bg-muted/30 rounded-lg space-y-2" data-testid={`earning-row-${move.id}`}>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="font-medium text-sm truncate">{move.pickupAddress?.split(',')[0]} → {move.dropoffAddress?.split(',')[0]}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2">
                          <span>{move.completedAt ? formatShortDate(move.completedAt) : "—"}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <div className="font-bold text-green-600" data-testid={`text-earning-${move.id}`}>
                          +{formatCurrency(driverEarning, move.currency || getUserCurrencyCode())}
                        </div>
                        {move.tip && move.tip > 0 && (
                          <div className="text-xs text-muted-foreground">
                            +{formatCurrency(move.tip, move.currency || getUserCurrencyCode())} {t("earnings.tip")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{t("earnings.serviceTotal")}: {formatCurrency(move.price, move.currency || getUserCurrencyCode())}</span>
                      <span>×</span>
                      <span>{commissionPercent}%</span>
                      <span>=</span>
                      <span className="text-green-600 font-medium">{formatCurrency(driverEarning, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground mb-1">{t("earnings.noCompletedMoves")}</p>
              <p className="text-sm text-muted-foreground mb-4">{t("earnings.startAccepting")}</p>
              <Link href="/available-jobs">
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t("earnings.findJobs")}
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
