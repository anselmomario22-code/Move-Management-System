import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useTranslation } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "wouter";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";
import {
  Package,
  Truck,
  CheckCircle,
  DollarSign,
  Users,
  AlertTriangle,
  Shield,
  Loader2,
  ArrowRight,
  Settings,
  MapPin,
} from "lucide-react";

interface DashboardStats {
  totalMoves: number;
  activeMoves: number;
  completedMoves: number;
  completedToday: number;
  totalDrivers: number;
  driversOnline: number;
  totalCustomers: number;
  revenue: number;
  failedPayments: number;
}


export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [bootstrapSecret, setBootstrapSecret] = useState("");

  const [maxDistanceInput, setMaxDistanceInput] = useState("");
  const isAdmin = profile?.role === "admin";

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats/dashboard"],
    enabled: isAdmin,
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const { data: shipments, isLoading: shipmentsLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/shipments"],
    enabled: isAdmin,
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const { data: maxDistanceSetting } = useQuery<{ key: string; value: string | null }>({
    queryKey: ["/api/settings", "max_job_distance_km"],
    queryFn: async () => {
      const res = await fetch("/api/settings/max_job_distance_km", { credentials: "include" });
      return res.json();
    },
    enabled: isAdmin,
  });

  const updateDistanceMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await apiRequest("PUT", "/api/admin/settings/max_job_distance_km", { value });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings", "max_job_distance_km"] });
      toast({ title: t("admin.settingsSaved"), description: t("admin.maxDistanceUpdated") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const bootstrapMutation = useMutation({
    mutationFn: async (secret: string) => {
      const res = await apiRequest("POST", "/api/admin/bootstrap", { secret });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      toast({
        title: t("admin.bootstrap"),
        description: t("admin.bootstrapDescription"),
      });
      setBootstrapSecret("");
    },
    onError: (error: Error) => {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 space-y-6">
        <div className="text-center space-y-2">
          <Shield className="h-12 w-12 text-primary mx-auto" />
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-admin-bootstrap-title">
            {t("admin.adminAccess")}
          </h1>
          <p className="text-muted-foreground">
            {t("admin.adminAccessDesc")}
          </p>
        </div>

        <Card data-testid="card-admin-bootstrap">
          <CardContent className="pt-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (bootstrapSecret.trim()) {
                  bootstrapMutation.mutate(bootstrapSecret.trim());
                }
              }}
              className="space-y-4"
            >
              <Input
                type="password"
                placeholder={t("admin.bootstrapSecret")}
                value={bootstrapSecret}
                onChange={(e) => setBootstrapSecret(e.target.value)}
                data-testid="input-bootstrap-secret"
              />
              <Button
                type="submit"
                className="w-full"
                disabled={bootstrapMutation.isPending || !bootstrapSecret.trim()}
                data-testid="button-bootstrap-submit"
              >
                {bootstrapMutation.isPending && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {t("admin.activateAdmin")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const kpiCards = [
    { title: t("admin.totalShipments"), value: stats?.totalMoves ?? 0, icon: Package, testId: "kpi-total-shipments" },
    { title: t("admin.activeShipments"), value: stats?.activeMoves ?? 0, icon: Truck, testId: "kpi-active-shipments" },
    { title: t("admin.completedToday"), value: stats?.completedToday ?? 0, icon: CheckCircle, testId: "kpi-completed-today" },
    { title: t("admin.revenue"), value: formatCurrency(stats?.revenue ?? 0), icon: DollarSign, testId: "kpi-revenue" },
    { title: t("admin.driversOnline"), value: stats?.driversOnline ?? 0, icon: Users, testId: "kpi-drivers-online" },
    { title: t("admin.failedPayments"), value: stats?.failedPayments ?? 0, icon: AlertTriangle, testId: "kpi-failed-payments" },
  ];

  const quickLinks = [
    { title: t("admin.manageShipments"), href: "/admin/shipments", icon: Package, description: t("admin.manageShipmentsDesc") },
    { title: t("admin.pricingRules"), href: "/admin/pricing", icon: DollarSign, description: t("admin.pricingSimulator") },
    { title: t("admin.countriesAndCities"), href: "/admin/countries", icon: Users, description: t("admin.countriesAndCitiesDesc") },
    { title: t("admin.settingsTitle"), href: "/admin/settings", icon: Settings, description: t("admin.settingsDescription") },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <RoleSwitchBanner currentRole="admin" />
      <div>
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-admin-title">
          {t("admin.dashboard")}
        </h1>
        <p className="text-muted-foreground mt-1">
          {t("admin.dashboardDesc")}
        </p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-7 w-16 bg-muted rounded-md animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {kpiCards.map((kpi) => (
            <Card key={kpi.testId} data-testid={kpi.testId}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {kpi.title}
                </CardTitle>
                <kpi.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{kpi.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="cursor-pointer hover-elevate" data-testid={`card-link-${link.title.toLowerCase().replace(/\s+/g, '-')}`}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="bg-primary/10 p-3 rounded-md">
                  <link.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">{link.title}</p>
                  <p className="text-sm text-muted-foreground">{link.description}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold text-foreground">{t("admin.platformSettings")}</h2>
        </div>
        <Card data-testid="card-platform-settings">
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="max-distance" className="flex items-center gap-1.5 text-sm font-medium">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  {t("admin.maxJobDistance")}
                </Label>
                <p className="text-xs text-muted-foreground">{t("admin.maxJobDistanceDesc")}</p>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-distance"
                    type="number"
                    min="1"
                    max="5000"
                    placeholder={maxDistanceSetting?.value || "100"}
                    value={maxDistanceInput}
                    onChange={(e) => setMaxDistanceInput(e.target.value)}
                    className="w-32"
                    data-testid="input-max-distance"
                  />
                  <span className="text-sm text-muted-foreground">km</span>
                  <Badge variant="outline" className="text-xs" data-testid="badge-current-distance">
                    {t("admin.currentValue")}: {maxDistanceSetting?.value || "100"} km
                  </Badge>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  if (maxDistanceInput && parseInt(maxDistanceInput) > 0) {
                    updateDistanceMutation.mutate(maxDistanceInput);
                    setMaxDistanceInput("");
                  }
                }}
                disabled={updateDistanceMutation.isPending || !maxDistanceInput || parseInt(maxDistanceInput) <= 0}
                data-testid="button-save-max-distance"
              >
                {updateDistanceMutation.isPending && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                {t("common.save")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">{t("admin.recentShipments")}</h2>
        {shipmentsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="h-5 w-full bg-muted rounded-md animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : shipments && shipments.length > 0 ? (
          <div className="space-y-3">
            {shipments.slice(0, 10).map((shipment: any, index: number) => (
              <Card key={shipment.id ?? index} data-testid={`card-shipment-${shipment.id ?? index}`}>
                <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium text-foreground">{t("admin.shipmentDetail")} #{shipment.id}</span>
                    <span className="text-sm text-muted-foreground">
                      {shipment.pickupAddress || "N/A"} &rarr; {shipment.dropoffAddress || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {shipment.price != null && (
                      <span className="text-sm font-medium text-foreground" data-testid={`text-shipment-price-${shipment.id}`}>
                        {formatCurrency(shipment.price)}
                      </span>
                    )}
                    <Badge
                      variant={shipment.status === "completed" ? "default" : shipment.status === "cancelled" ? "destructive" : "secondary"}
                      data-testid={`badge-shipment-status-${shipment.id}`}
                    >
                      {shipment.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              {t("admin.noShipmentsFound")}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
