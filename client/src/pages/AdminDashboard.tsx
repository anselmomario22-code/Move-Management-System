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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Globe,
  Smartphone,
  Car,
  UserCheck,
  UserPlus,
  Activity,
  BarChart3,
  Mail,
  FileText,
  CreditCard,
  Phone,
  Calendar,
} from "lucide-react";

interface AppStats {
  users: number;
  customers: number;
  drivers: number;
  moves: number;
  revenue: number;
}

interface StatsByApp {
  web_app: AppStats;
  customer_app: AppStats;
  driver_app: AppStats;
  totals: {
    users: number;
    customers: number;
    drivers: number;
    moves: number;
    revenue: number;
    driversOnline: number;
    activeMoves: number;
    completedToday: number;
    failedPayments: number;
  };
}

interface ProfileWithUser {
  id: number;
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
  registeredFrom?: string;
  verificationStatus?: string;
  createdAt?: string;
}

function AppUserList({ appSource }: { appSource: string }) {
  const { t } = useTranslation();
  const { data: users, isLoading } = useQuery<ProfileWithUser[]>({
    queryKey: ["/api/admin/users-by-app", appSource],
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-muted rounded-full animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-muted rounded-md animate-pulse" />
                  <div className="h-3 w-48 bg-muted rounded-md animate-pulse" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground" data-testid={`text-no-users-${appSource}`}>
          {t("admin.noUsersFound")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2" data-testid={`user-list-${appSource}`}>
      <p className="text-sm text-muted-foreground" data-testid={`text-user-count-${appSource}`}>
        {users.length} user(s)
      </p>
      {users.map((user, index) => (
        <Card key={user.id ?? index} data-testid={`card-user-${appSource}-${user.id ?? index}`}>
          <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-10 w-10 shrink-0">
                <AvatarImage src={user.avatarUrl || undefined} alt={`${user.firstName} ${user.lastName}`} />
                <AvatarFallback>
                  {(user.firstName?.[0] || "").toUpperCase()}
                  {(user.lastName?.[0] || "").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate" data-testid={`text-user-name-${user.id}`}>
                  {user.firstName} {user.lastName}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {user.email && (
                    <span className="text-sm text-muted-foreground truncate flex items-center gap-1" data-testid={`text-user-email-${user.id}`}>
                      <Mail className="w-3 h-3 shrink-0" />
                      {user.email}
                    </span>
                  )}
                  {user.phone && (
                    <span className="text-sm text-muted-foreground flex items-center gap-1" data-testid={`text-user-phone-${user.id}`}>
                      <Phone className="w-3 h-3 shrink-0" />
                      {user.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="secondary"
                className="text-xs"
                data-testid={`badge-user-role-${user.id}`}
              >
                {user.role === "admin" ? "Admin" : user.role === "driver" ? "Driver" : "Customer"}
              </Badge>
              {user.verificationStatus === "verified" && (
                <Badge variant="outline" className="text-xs" data-testid={`badge-user-verified-${user.id}`}>
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {t("admin.verified")}
                </Badge>
              )}
              {user.createdAt && (
                <span className="text-xs text-muted-foreground flex items-center gap-1" data-testid={`text-user-date-${user.id}`}>
                  <Calendar className="w-3 h-3" />
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function AppKpiCards({ stats, isLoading }: { stats?: AppStats; isLoading: boolean }) {
  const { t } = useTranslation();

  const cards = [
    { title: t("admin.users"), value: stats?.users ?? 0, icon: Users, testId: "kpi-app-users" },
    { title: t("admin.customersRole"), value: stats?.customers ?? 0, icon: UserCheck, testId: "kpi-app-customers" },
    { title: t("admin.driversRole"), value: stats?.drivers ?? 0, icon: Truck, testId: "kpi-app-drivers" },
    { title: t("admin.totalShipments"), value: stats?.moves ?? 0, icon: Package, testId: "kpi-app-moves" },
    { title: t("admin.revenue"), value: formatCurrency(stats?.revenue ?? 0), icon: DollarSign, testId: "kpi-app-revenue" },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <div className="h-4 w-20 bg-muted rounded-md animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-7 w-14 bg-muted rounded-md animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((kpi) => (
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
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [maxDistanceInput, setMaxDistanceInput] = useState("");
  const isAdmin = profile?.role === "admin";

  const { data: statsByApp, isLoading: statsByAppLoading } = useQuery<StatsByApp>({
    queryKey: ["/api/admin/stats-by-app"],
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

  const totals = statsByApp?.totals;

  const globalKpiCards = [
    { title: t("admin.users"), value: totals?.users ?? 0, icon: Users, testId: "kpi-total-users" },
    { title: t("admin.customersRole"), value: totals?.customers ?? 0, icon: UserCheck, testId: "kpi-total-customers" },
    { title: t("admin.driversRole"), value: totals?.drivers ?? 0, icon: Truck, testId: "kpi-total-drivers" },
    { title: t("admin.totalShipments"), value: totals?.moves ?? 0, icon: Package, testId: "kpi-total-moves" },
    { title: t("admin.revenue"), value: formatCurrency(totals?.revenue ?? 0), icon: DollarSign, testId: "kpi-total-revenue" },
    { title: t("admin.driversOnline"), value: totals?.driversOnline ?? 0, icon: Activity, testId: "kpi-drivers-online" },
    { title: t("admin.activeShipments"), value: totals?.activeMoves ?? 0, icon: Truck, testId: "kpi-active-moves" },
    { title: t("admin.completedToday"), value: totals?.completedToday ?? 0, icon: CheckCircle, testId: "kpi-completed-today" },
    { title: t("admin.failedPayments"), value: totals?.failedPayments ?? 0, icon: AlertTriangle, testId: "kpi-failed-payments" },
  ];

  const quickLinks = [
    { title: t("admin.manageShipments"), href: "/admin/shipments", icon: Package, description: t("admin.manageShipmentsDesc") },
    { title: t("admin.users"), href: "/admin/users", icon: Users, description: t("admin.usersDesc") },
    { title: t("admin.driversRole"), href: "/admin/drivers", icon: Truck, description: "Manage drivers" },
    { title: t("admin.pricingRules"), href: "/admin/pricing", icon: DollarSign, description: t("admin.pricingSimulator") },
    { title: t("admin.countriesAndCities"), href: "/admin/countries", icon: Globe, description: t("admin.countriesAndCitiesDesc") },
    { title: t("admin.settingsTitle"), href: "/admin/settings", icon: Settings, description: "Platform settings" },
    { title: t("admin.invitations"), href: "/admin/invitations", icon: UserPlus, description: "Manage invitations" },
    { title: "Finance", href: "/admin/finance", icon: CreditCard, description: "Financial overview" },
    { title: "Reports", href: "/admin/reports", icon: BarChart3, description: "Analytics and reports" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <RoleSwitchBanner currentRole="admin" />

      <div data-testid="admin-header">
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-admin-title">
          Centro de Controle MAAV
        </h1>
        <p className="text-muted-foreground mt-1" data-testid="text-admin-description">
          {t("admin.dashboardDesc")}
        </p>
      </div>

      <Tabs defaultValue="all" className="space-y-6" data-testid="admin-tabs">
        <TabsList className="grid w-full grid-cols-4" data-testid="admin-tabs-list">
          <TabsTrigger value="all" data-testid="tab-all-apps">
            <Globe className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
            Todos os Apps
          </TabsTrigger>
          <TabsTrigger value="web_app" data-testid="tab-web-app">
            <Globe className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
            Web App
          </TabsTrigger>
          <TabsTrigger value="customer_app" data-testid="tab-customer-app">
            <Smartphone className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
            App Cliente
          </TabsTrigger>
          <TabsTrigger value="driver_app" data-testid="tab-driver-app">
            <Car className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
            App Driver
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-8" data-testid="tab-content-all">
          {statsByAppLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {globalKpiCards.map((kpi) => (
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

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-quick-nav-title">
              {t("admin.overview")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <Card className="cursor-pointer hover-elevate" data-testid={`card-nav-${link.href.split("/").pop()}`}>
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
                    <div className="flex items-center gap-2 flex-wrap">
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
        </TabsContent>

        <TabsContent value="web_app" className="space-y-6" data-testid="tab-content-web-app">
          <div className="flex items-center gap-3">
            <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 no-default-hover-elevate no-default-active-elevate" data-testid="badge-web-app">
              <Globe className="w-3.5 h-3.5 mr-1" />
              Web App
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-web-app-title">Web App</h2>
          </div>

          <AppKpiCards stats={statsByApp?.web_app} isLoading={statsByAppLoading} />

          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/admin/users">
              <Button variant="outline" size="sm" data-testid="link-manage-web-users">
                <Users className="w-4 h-4 mr-1.5" />
                Manage Web App Users
              </Button>
            </Link>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground" data-testid="text-web-app-users-title">
              Users registered from Web App
            </h3>
            <AppUserList appSource="web_app" />
          </div>
        </TabsContent>

        <TabsContent value="customer_app" className="space-y-6" data-testid="tab-content-customer-app">
          <div className="flex items-center gap-3">
            <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300 no-default-hover-elevate no-default-active-elevate" data-testid="badge-customer-app">
              <Smartphone className="w-3.5 h-3.5 mr-1" />
              App Cliente
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-customer-app-title">App Cliente</h2>
          </div>

          <AppKpiCards stats={statsByApp?.customer_app} isLoading={statsByAppLoading} />

          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/admin/users">
              <Button variant="outline" size="sm" data-testid="link-manage-customer-users">
                <Users className="w-4 h-4 mr-1.5" />
                Manage Customer App Users
              </Button>
            </Link>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground" data-testid="text-customer-app-users-title">
              Users registered from App Cliente
            </h3>
            <AppUserList appSource="customer_app" />
          </div>
        </TabsContent>

        <TabsContent value="driver_app" className="space-y-6" data-testid="tab-content-driver-app">
          <div className="flex items-center gap-3">
            <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300 no-default-hover-elevate no-default-active-elevate" data-testid="badge-driver-app">
              <Car className="w-3.5 h-3.5 mr-1" />
              App Driver
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-driver-app-title">App Driver</h2>
          </div>

          <AppKpiCards stats={statsByApp?.driver_app} isLoading={statsByAppLoading} />

          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/admin/drivers">
              <Button variant="outline" size="sm" data-testid="link-manage-driver-users">
                <Truck className="w-4 h-4 mr-1.5" />
                Manage Driver App Users
              </Button>
            </Link>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground" data-testid="text-driver-app-users-title">
              Users registered from App Driver
            </h3>
            <AppUserList appSource="driver_app" />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
