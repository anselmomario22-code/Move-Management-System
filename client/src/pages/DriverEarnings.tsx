import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, DollarSign, Clock, Wallet, TrendingUp, ExternalLink, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import type { MoveWithDetails } from "@shared/schema";
import { formatCurrency } from "@/lib/currency";

interface EarningsData {
  totalEarnings: number;
  pendingEarnings: number;
  withdrawnEarnings: number;
  recentMoves: MoveWithDetails[];
}

export default function DriverEarnings() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: earnings, isLoading, isError, error } = useQuery<EarningsData>({
    queryKey: ["/api/profiles/earnings"],
  });

  // Check if acting as driver
  const isActingAsDriver = profile?.role === 'driver' || 
    (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');

  // Redirect non-drivers
  if (!profileLoading && profile && !isActingAsDriver) {
    const effectiveRole = profile.activeRole || profile.role;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Driver Access Only</h2>
            <p className="text-muted-foreground mb-4">
              The earnings page is only available for drivers.
            </p>
            <Link href={effectiveRole === 'customer' ? '/dashboard' : '/'}>
              <Button data-testid="button-go-back">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading || profileLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-muted rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/driver">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Earnings</h1>
        </div>
        <Card className="p-8 text-center">
          <p className="text-destructive mb-2">Failed to load earnings</p>
          <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again later."}</p>
          <Link href="/driver">
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Earnings",
      value: formatCurrency(earnings?.totalEarnings || 0),
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Pending",
      value: formatCurrency(earnings?.pendingEarnings || 0),
      icon: Clock,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: "Withdrawn",
      value: formatCurrency(earnings?.withdrawnEarnings || 0),
      icon: Wallet,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/driver">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Earnings</h1>
          <p className="text-muted-foreground text-sm">Track your income from completed moves</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="overflow-hidden">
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
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Recent Earnings
              </CardTitle>
              <CardDescription>Your completed moves and earnings history</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {earnings?.recentMoves && earnings.recentMoves.length > 0 ? (
            <div className="space-y-3">
              {earnings.recentMoves.map((move) => (
                <div 
                  key={move.id} 
                  className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50"
                  data-testid={`earning-item-${move.id}`}
                >
                  <div className="space-y-1">
                    <div className="font-medium text-sm">
                      {move.pickupAddress?.split(',')[0]} → {move.dropoffAddress?.split(',')[0]}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>{move.vehicleType?.name}</span>
                      <span>•</span>
                      <span>{move.completedAt ? format(new Date(move.completedAt), "MMM d, h:mm a") : "—"}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-green-600">
                      +{formatCurrency(move.price, move.currency || "BRL")}
                    </div>
                    {move.tip && move.tip > 0 && (
                      <div className="text-xs text-muted-foreground">
                        +{formatCurrency(move.tip, move.currency || "BRL")} tip
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No completed moves yet</p>
              <p className="text-sm">Start accepting jobs to earn money!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
