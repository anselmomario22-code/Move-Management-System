import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useTranslation } from "@/lib/i18n";
import { formatAdminCurrency, initExchangeRates, getExchangeRateDate } from "@/lib/currency";
import { formatDate } from "@/lib/date-format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Link } from "wouter";
import { PhoneCountrySelector, parsePhoneNumber, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { getUserCountryCode } from "@/lib/currency";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";
import type { PlatformSetting } from "@shared/schema";
import {
  Package, Truck, CheckCircle, DollarSign, Users, AlertTriangle, Shield,
  Loader2, ArrowRight, Settings, Globe, Smartphone, Car, UserCheck,
  UserPlus, Activity, BarChart3, Mail, CreditCard, Phone, Calendar,
  Save, Trash2, Edit, Search, X,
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

interface AppUser {
  id: number;
  userId: string;
  role: string;
  phone?: string;
  verificationStatus?: string;
  createdAt?: string;
  isAvailable?: boolean;
  registeredFrom?: string;
  profilePhotoUrl?: string;
  canBeDriver?: boolean;
  adminLevel?: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImageUrl?: string;
  };
}

interface SettingConfig {
  key: string;
  label: string;
  description: string;
  type: "number" | "text" | "boolean";
  defaultValue: string;
  min?: number;
  max?: number;
  unit?: string;
  appScope: "cross_platform" | "web_app" | "customer_app" | "driver_app";
}

function KpiCard({ title, value, icon: Icon, testId, isLoading }: {
  title: string;
  value: string | number;
  icon: typeof Users;
  testId: string;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <Card data-testid={testId}>
        <CardContent className="p-4">
          <div className="h-14 bg-muted rounded-md animate-pulse" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card data-testid={testId}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</span>
          <div className="p-1.5 rounded-md bg-primary/10">
            <Icon className="h-3.5 w-3.5 text-primary" />
          </div>
        </div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}

function AppKpiCards({ stats, isLoading }: { stats?: AppStats; isLoading: boolean }) {
  const { t } = useTranslation();
  const cards = [
    { title: t("admin.users"), value: stats?.users ?? 0, icon: Users, testId: "kpi-app-users" },
    { title: t("admin.customers"), value: stats?.customers ?? 0, icon: UserCheck, testId: "kpi-app-customers" },
    { title: t("admin.drivers"), value: stats?.drivers ?? 0, icon: Truck, testId: "kpi-app-drivers" },
    { title: t("admin.orders"), value: stats?.moves ?? 0, icon: Package, testId: "kpi-app-moves" },
    { title: t("admin.revenue"), value: formatAdminCurrency(stats?.revenue ?? 0, "BRL"), icon: DollarSign, testId: "kpi-app-revenue" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map((kpi) => (
        <KpiCard key={kpi.testId} {...kpi} isLoading={isLoading} />
      ))}
    </div>
  );
}

function AppUserManager({ appSource }: { appSource: string }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deleteUser, setDeleteUser] = useState<AppUser | null>(null);
  const [editRole, setEditRole] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPhoneCountry, setEditPhoneCountry] = useState(getUserCountryCode() || "BR");
  const [editVerification, setEditVerification] = useState("");

  const { data: users, isLoading } = useQuery<AppUser[]>({
    queryKey: ["/api/admin/users-by-app", appSource],
    refetchInterval: 10000,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async ({ userId, updates }: { userId: string; updates: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/profiles/${userId}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users-by-app", appSource] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats-by-app"] });
      toast({ title: t("admin.userUpdated") });
      setEditingUser(null);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.updateFailed"), description: error.message, variant: "destructive" });
    },
  });

  const deleteProfileMutation = useMutation({
    mutationFn: async ({ userId, profileId }: { userId: string; profileId: number }) => {
      const res = await apiRequest("DELETE", `/api/admin/profiles/${userId}?profileId=${profileId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users-by-app", appSource] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats-by-app"] });
      toast({ title: t("admin.userDeleted") });
      setDeleteUser(null);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.deleteFailed"), description: error.message, variant: "destructive" });
    },
  });

  const filteredUsers = users?.filter((u) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const name = `${u.user?.firstName || ""} ${u.user?.lastName || ""}`.toLowerCase();
    const email = (u.user?.email || "").toLowerCase();
    return name.includes(term) || email.includes(term) || (u.phone || "").includes(term);
  });

  const openEdit = (user: AppUser) => {
    setEditingUser(user);
    setEditRole(user.role);
    if (user.phone) {
      const parsed = parsePhoneNumber(user.phone);
      setEditPhone(parsed.phone);
      setEditPhoneCountry(parsed.countryCode);
    } else {
      setEditPhone("");
      setEditPhoneCountry(getUserCountryCode() || "BR");
    }
    setEditVerification(user.verificationStatus || "pending");
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <Card key={i}><CardContent className="p-4"><div className="h-12 bg-muted rounded-md animate-pulse" /></CardContent></Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("admin.searchByNameEmailPhone")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
            data-testid={`input-search-${appSource}`}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              data-testid={`button-clear-search-${appSource}`}
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
        <Badge variant="outline" className="text-xs" data-testid={`badge-user-count-${appSource}`}>
          {filteredUsers?.length || 0} {t("admin.userCount")}
        </Badge>
      </div>

      {!filteredUsers || filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground" data-testid={`text-no-users-${appSource}`}>
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">{t("admin.noUsersFound")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredUsers.map((user) => (
            <Card key={user.id} data-testid={`card-user-${appSource}-${user.id}`}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={user.profilePhotoUrl || user.user?.profileImageUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {(user.user?.firstName?.[0] || "").toUpperCase()}
                      {(user.user?.lastName?.[0] || "").toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground truncate text-sm" data-testid={`text-user-name-${user.id}`}>
                      {user.user?.firstName} {user.user?.lastName}
                    </p>
                    <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
                      {user.user?.email && (
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3 shrink-0" />
                          {user.user.email}
                        </span>
                      )}
                      {user.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 shrink-0" />
                          {user.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Badge variant="secondary" className="text-xs" data-testid={`badge-role-${user.id}`}>
                    {user.role === "admin" ? "Admin" : user.role === "driver" ? t("admin.driverBadge") : t("admin.customerBadge")}
                  </Badge>
                  {user.verificationStatus === "approved" && (
                    <Badge variant="outline" className="text-xs text-green-700 dark:text-green-400 border-green-300 dark:border-green-700">
                      <CheckCircle className="w-3 h-3 mr-0.5" /> {t("admin.verified")}
                    </Badge>
                  )}
                  {user.createdAt && (
                    <span className="text-xs text-muted-foreground hidden sm:flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(user.createdAt)}
                    </span>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => openEdit(user)} data-testid={`button-edit-user-${user.id}`}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteUser(user)} data-testid={`button-delete-user-${user.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.editUser")}</DialogTitle>
            <DialogDescription>
              {editingUser?.user?.firstName} {editingUser?.user?.lastName} - {editingUser?.user?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("admin.role")}</Label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger data-testid="select-edit-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">{t("admin.customerBadge")}</SelectItem>
                  <SelectItem value="driver">{t("admin.driverBadge")}</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.phone")}</Label>
              <PhoneCountrySelector
                selectedCountry={editPhoneCountry}
                onCountryChange={setEditPhoneCountry}
                phone={editPhone}
                onPhoneChange={setEditPhone}
                data-testid="input-edit-phone"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.verificationStatus")}</Label>
              <Select value={editVerification} onValueChange={setEditVerification}>
                <SelectTrigger data-testid="select-edit-verification"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">{t("admin.pending")}</SelectItem>
                  <SelectItem value="approved">{t("admin.approved")}</SelectItem>
                  <SelectItem value="rejected">{t("admin.rejected")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>{t("common.cancel")}</Button>
            <Button
              onClick={() => {
                if (editingUser) {
                  updateProfileMutation.mutate({
                    userId: editingUser.userId,
                    updates: { role: editRole, phone: editPhone.trim() ? getFullPhoneNumber(editPhone, editPhoneCountry) : "", verificationStatus: editVerification }
                  });
                }
              }}
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t("admin.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteUser} onOpenChange={() => setDeleteUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.confirmDelete")}</DialogTitle>
            <DialogDescription>
              {t("admin.confirmDeleteUserDesc").replace("{name}", `${deleteUser?.user?.firstName} ${deleteUser?.user?.lastName}`)}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUser(null)}>{t("common.cancel")}</Button>
            <Button
              variant="destructive"
              onClick={() => deleteUser && deleteProfileMutation.mutate({ userId: deleteUser.userId, profileId: deleteUser.id })}
              disabled={deleteProfileMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t("admin.confirmDelete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AppSettingsSection({ appScope, settingsConfig, allSettings }: {
  appScope: string;
  settingsConfig: SettingConfig[];
  allSettings?: PlatformSetting[];
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [localValues, setLocalValues] = useState<Record<string, string>>({});
  const [pendingChanges, setPendingChanges] = useState<Set<string>>(new Set());

  const relevantSettings = settingsConfig.filter(
    (s) => s.appScope === appScope || s.appScope === "cross_platform"
  );

  useEffect(() => {
    if (allSettings) {
      const values: Record<string, string> = {};
      allSettings.forEach((s) => { values[s.key] = s.value; });
      relevantSettings.forEach((config) => {
        if (!values[config.key]) values[config.key] = config.defaultValue;
      });
      setLocalValues(values);
    }
  }, [allSettings]);

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const res = await apiRequest("PUT", `/api/admin/settings/${key}`, { value });
      return res.json();
    },
    onSuccess: (_data: any, variables: { key: string; value: string }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      setPendingChanges((prev) => {
        const next = new Set(prev);
        next.delete(variables.key);
        return next;
      });
      toast({ title: t("admin.settingUpdated") });
    },
    onError: (error: Error) => {
      toast({ title: t("admin.settingUpdateFailed"), description: error.message, variant: "destructive" });
    },
  });

  function handleValueChange(key: string, value: string) {
    setLocalValues((prev) => ({ ...prev, [key]: value }));
    setPendingChanges((prev) => new Set(prev).add(key));
  }

  function handleSave(key: string) {
    const value = localValues[key];
    if (value !== undefined) updateSettingMutation.mutate({ key, value });
  }

  function handleSaveAll() {
    pendingChanges.forEach((key) => {
      const value = localValues[key];
      if (value !== undefined) updateSettingMutation.mutate({ key, value });
    });
  }

  if (relevantSettings.length === 0) return null;

  return (
    <Card data-testid={`card-settings-${appScope}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings className="h-4 w-4 text-primary" />
            {t("admin.settings")}
          </CardTitle>
          {pendingChanges.size > 0 && (
            <Button size="sm" onClick={handleSaveAll} disabled={updateSettingMutation.isPending} data-testid={`button-save-all-${appScope}`}>
              {updateSettingMutation.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
              <Save className="h-3 w-3 mr-1" />
              {t("admin.save")} ({pendingChanges.size})
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {relevantSettings.map((config) => {
          const currentValue = localValues[config.key] ?? config.defaultValue;
          const hasChange = pendingChanges.has(config.key);

          return (
            <div key={config.key} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-md border bg-muted/30" data-testid={`setting-${config.key}`}>
              <div className="flex-1 min-w-0">
                <Label className="text-sm font-medium">{config.label}</Label>
                <p className="text-xs text-muted-foreground">{config.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {config.type === "boolean" ? (
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={currentValue === "true"}
                      onCheckedChange={(checked) => handleValueChange(config.key, String(checked))}
                      data-testid={`switch-${config.key}`}
                    />
                    <span className="text-xs text-muted-foreground w-14">
                      {currentValue === "true" ? t("admin.settingEnabled") : t("admin.settingDisabled")}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type={config.type === "number" ? "number" : "text"}
                      min={config.min}
                      max={config.max}
                      value={currentValue}
                      onChange={(e) => handleValueChange(config.key, e.target.value)}
                      className="w-28 text-sm"
                      data-testid={`input-${config.key}`}
                    />
                    {config.unit && <span className="text-xs text-muted-foreground">{config.unit}</span>}
                  </div>
                )}
                <Button
                  size="icon"
                  variant={hasChange ? "default" : "ghost"}
                  onClick={() => handleSave(config.key)}
                  disabled={updateSettingMutation.isPending || !hasChange}
                  data-testid={`button-save-${config.key}`}
                >
                  <Save className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    if (isAdmin) {
      initExchangeRates();
    }
  }, [isAdmin]);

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

  const { data: exchangeRatesData } = useQuery<{ rates: Record<string, number>; date: string }>({
    queryKey: ["/api/exchange-rates"],
    enabled: isAdmin,
    staleTime: 6 * 60 * 60 * 1000,
  });

  const { data: allSettings } = useQuery<PlatformSetting[]>({
    queryKey: ["/api/settings"],
    enabled: isAdmin,
    staleTime: 5000,
  });

  const bootstrapMutation = useMutation({
    mutationFn: async (secret: string) => {
      const res = await apiRequest("POST", "/api/admin/bootstrap", { secret });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      toast({ title: t("admin.adminActivated") });
      setBootstrapSecret("");
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const settingsConfig: SettingConfig[] = [
    { key: "platform_name", label: t("admin.platformName"), description: t("admin.platformNameDesc"), type: "text", defaultValue: "MAAV Logistics", appScope: "cross_platform" },
    { key: "support_email", label: t("admin.supportEmail"), description: t("admin.supportEmailDesc"), type: "text", defaultValue: "support@maav.com", appScope: "cross_platform" },
    { key: "support_phone", label: t("admin.supportPhone"), description: t("admin.supportPhoneDesc"), type: "text", defaultValue: "", appScope: "cross_platform" },
    { key: "default_currency", label: t("admin.defaultCurrency"), description: t("admin.defaultCurrencyDesc"), type: "text", defaultValue: "BRL", appScope: "cross_platform" },
    { key: "maintenance_mode", label: t("admin.maintenanceMode"), description: t("admin.maintenanceModeDesc"), type: "boolean", defaultValue: "false", appScope: "cross_platform" },
    { key: "max_job_distance_small_km", label: t("admin.maxDistanceSmall"), description: t("admin.maxDistanceSmallDesc"), type: "number", defaultValue: "50", min: 1, max: 5000, unit: "km", appScope: "driver_app" },
    { key: "max_job_distance_large_km", label: t("admin.maxDistanceLarge"), description: t("admin.maxDistanceLargeDesc"), type: "number", defaultValue: "200", min: 1, max: 5000, unit: "km", appScope: "driver_app" },
    { key: "driver_commission_percentage", label: t("admin.driverCommission"), description: t("admin.driverCommissionDesc"), type: "number", defaultValue: "80", min: 1, max: 100, unit: "%", appScope: "cross_platform" },
    { key: "min_driver_rating", label: t("admin.minDriverRating"), description: t("admin.minDriverRatingDesc"), type: "number", defaultValue: "3.5", min: 1, max: 5, appScope: "driver_app" },
    { key: "max_active_jobs_per_driver", label: t("admin.maxActiveJobs"), description: t("admin.maxActiveJobsDesc"), type: "number", defaultValue: "3", min: 1, max: 20, appScope: "driver_app" },
    { key: "auto_approve_drivers", label: t("admin.autoApproveDrivers"), description: t("admin.autoApproveDriversDesc"), type: "boolean", defaultValue: "false", appScope: "driver_app" },
    { key: "require_driver_documents", label: t("admin.requireDocuments"), description: t("admin.requireDocumentsDesc"), type: "boolean", defaultValue: "true", appScope: "driver_app" },
    { key: "cancellation_fee_percentage", label: t("admin.cancellationFee"), description: t("admin.cancellationFeeDesc"), type: "number", defaultValue: "5", min: 0, max: 100, unit: "%", appScope: "cross_platform" },
    { key: "cancellation_grace_period_minutes", label: t("admin.cancellationGrace"), description: t("admin.cancellationGraceDesc"), type: "number", defaultValue: "30", min: 0, max: 1440, unit: "min", appScope: "cross_platform" },
    { key: "enable_tipping", label: t("admin.enableTipping"), description: t("admin.enableTippingDesc"), type: "boolean", defaultValue: "true", appScope: "customer_app" },
    { key: "max_active_bookings_per_customer", label: t("admin.maxActiveBookings"), description: t("admin.maxActiveBookingsDesc"), type: "number", defaultValue: "5", min: 1, max: 50, appScope: "customer_app" },
    { key: "enable_customer_ratings", label: t("admin.enableRatings"), description: t("admin.enableRatingsDesc"), type: "boolean", defaultValue: "true", appScope: "customer_app" },
    { key: "allow_guest_booking", label: t("admin.allowGuestBooking"), description: t("admin.allowGuestBookingDesc"), type: "boolean", defaultValue: "false", appScope: "customer_app" },
  ];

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
          <p className="text-muted-foreground">{t("admin.adminAccessDesc")}</p>
        </div>
        <Card data-testid="card-admin-bootstrap">
          <CardContent className="pt-6">
            <form onSubmit={(e) => { e.preventDefault(); if (bootstrapSecret.trim()) bootstrapMutation.mutate(bootstrapSecret.trim()); }} className="space-y-4">
              <Input type="password" placeholder={t("admin.bootstrapSecret")} value={bootstrapSecret} onChange={(e) => setBootstrapSecret(e.target.value)} data-testid="input-bootstrap-secret" />
              <Button type="submit" className="w-full" disabled={bootstrapMutation.isPending || !bootstrapSecret.trim()} data-testid="button-bootstrap-submit">
                {bootstrapMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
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
    { title: t("admin.users"), value: totals?.users ?? 0, icon: Users, testId: "kpi-global-users" },
    { title: t("admin.customers"), value: totals?.customers ?? 0, icon: UserCheck, testId: "kpi-global-customers" },
    { title: t("admin.drivers"), value: totals?.drivers ?? 0, icon: Truck, testId: "kpi-global-drivers" },
    { title: t("admin.orders"), value: totals?.moves ?? 0, icon: Package, testId: "kpi-global-moves" },
    { title: t("admin.revenue"), value: formatAdminCurrency(totals?.revenue ?? 0, "BRL"), icon: DollarSign, testId: "kpi-global-revenue" },
    { title: t("admin.driversOnline"), value: totals?.driversOnline ?? 0, icon: Activity, testId: "kpi-global-online" },
    { title: t("admin.activeOrders"), value: totals?.activeMoves ?? 0, icon: Truck, testId: "kpi-global-active" },
    { title: t("admin.completedToday"), value: totals?.completedToday ?? 0, icon: CheckCircle, testId: "kpi-global-completed" },
    { title: t("admin.failedPayments"), value: totals?.failedPayments ?? 0, icon: AlertTriangle, testId: "kpi-global-failed" },
  ];

  const quickLinks = [
    { title: t("admin.manageOrders"), href: "/admin/shipments", icon: Package, description: t("admin.manageOrdersDesc") },
    { title: t("admin.users"), href: "/admin/users", icon: Users, description: t("admin.manageUsersDesc") },
    { title: t("admin.drivers"), href: "/admin/drivers", icon: Truck, description: t("admin.manageDriversDesc") },
    { title: t("admin.managePricing"), href: "/admin/pricing", icon: DollarSign, description: t("admin.managePricingDesc") },
    { title: t("admin.manageCountries"), href: "/admin/countries", icon: Globe, description: t("admin.manageCountriesDesc") },
    { title: t("admin.manageInvitations"), href: "/admin/invitations", icon: UserPlus, description: t("admin.manageInvitationsDesc") },
    { title: t("admin.manageFinance"), href: "/admin/finance", icon: CreditCard, description: t("admin.manageFinanceDesc") },
    { title: t("admin.manageReports"), href: "/admin/reports", icon: BarChart3, description: t("admin.manageReportsDesc") },
  ];

  const exchangeRateItems = [
    { from: "USD", to: "BRL", label: "BRL" },
    { from: "USD", to: "EUR", label: "EUR" },
    { from: "USD", to: "AED", label: "AED" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <RoleSwitchBanner currentRole="admin" />

      <div data-testid="admin-header">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground" data-testid="text-admin-title">
              {t("admin.controlCenter")}
            </h1>
            <p className="text-muted-foreground text-sm">
              {t("admin.controlCenterDesc")}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap" data-testid="exchange-rates-display">
            <Badge variant="outline" className="flex items-center gap-1.5 text-xs" data-testid="badge-admin-currency">
              <DollarSign className="h-3 w-3" />
              {t("admin.valuesInUsd")}
              {getExchangeRateDate() && (
                <span className="text-muted-foreground ml-1">({getExchangeRateDate().split("-").reverse().join("-")})</span>
              )}
            </Badge>
            {exchangeRateItems.map(({ from, to, label }) => {
              const rate = exchangeRatesData?.rates?.[to];
              return (
                <div
                  key={to}
                  className="flex items-center gap-1.5 bg-muted/40 border rounded-md px-2.5 py-1"
                  data-testid={`rate-${to}`}
                >
                  <span className="text-xs font-medium text-foreground">
                    1 {from} = {rate ? rate.toFixed(2) : "..."} {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Tabs defaultValue="all" className="space-y-6" data-testid="admin-tabs">
        <div className="sticky top-14 z-50 bg-background/95 backdrop-blur-sm pb-2 pt-1 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 border-b">
          <TabsList className="grid w-full grid-cols-4" data-testid="admin-tabs-list">
            <TabsTrigger value="all" className="text-xs sm:text-sm" data-testid="tab-all-apps">
              <Globe className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
              {t("admin.allApps")}
            </TabsTrigger>
            <TabsTrigger value="web_app" className="text-xs sm:text-sm" data-testid="tab-web-app">
              <Globe className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
              Web App
            </TabsTrigger>
            <TabsTrigger value="customer_app" className="text-xs sm:text-sm" data-testid="tab-customer-app">
              <Smartphone className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
              {t("admin.customerAppTitle")}
            </TabsTrigger>
            <TabsTrigger value="driver_app" className="text-xs sm:text-sm" data-testid="tab-driver-app">
              <Car className="w-4 h-4 mr-1.5 hidden sm:inline-block" />
              {t("admin.driverAppTitle")}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all" className="space-y-6" data-testid="tab-content-all">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {globalKpiCards.map((kpi) => (
              <KpiCard key={kpi.testId} {...kpi} isLoading={statsByAppLoading} />
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-quick-nav-title">{t("admin.quickNav")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickLinks.map((link, idx) => (
                <Link key={link.href} href={link.href}>
                  <Card className="cursor-pointer h-full hover-elevate hover:border-primary/30" data-testid={`card-nav-${link.href.split("/").pop()}`}>
                    <CardContent className="flex items-center gap-3 p-4">
                      <div className="p-2.5 rounded-md shrink-0 bg-primary/10">
                        <link.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground">{link.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{link.description}</p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-foreground" data-testid="text-recent-shipments-title">{t("admin.recentOrders")}</h2>
              <Link href="/admin/shipments">
                <Button variant="outline" size="sm" data-testid="button-view-all-shipments">
                  {t("admin.viewAll")}
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
            </div>
            {shipmentsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Card key={i}><CardContent className="p-4"><div className="h-10 bg-muted rounded-md animate-pulse" /></CardContent></Card>
                ))}
              </div>
            ) : shipments && shipments.length > 0 ? (
              <div className="space-y-2">
                {shipments.slice(0, 8).map((s: any, i: number) => (
                  <Card key={s.id ?? i} data-testid={`card-shipment-${s.id ?? i}`}>
                    <CardContent className="flex items-center justify-between gap-3 p-3">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-medium text-sm text-foreground" data-testid={`text-shipment-order-${s.id ?? i}`}>
                          {t("admin.orderNumber")} #{s.orderNumber || s.id}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {s.pickupAddress || "N/A"} → {s.dropoffAddress || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {s.createdAt && (
                          <span className="text-xs text-muted-foreground hidden sm:block" data-testid={`text-shipment-date-${s.id ?? i}`}>
                            {formatDate(s.createdAt)}
                          </span>
                        )}
                        {s.price != null && (
                          <span className="text-sm font-medium text-foreground" data-testid={`text-shipment-price-${s.id ?? i}`}>
                            {formatAdminCurrency(s.price, "BRL")}
                          </span>
                        )}
                        <Badge
                          variant={s.status === "completed" ? "default" : s.status === "cancelled" ? "destructive" : "secondary"}
                          className="text-xs"
                          data-testid={`badge-shipment-status-${s.id ?? i}`}
                        >
                          {s.status === "completed" ? t("admin.statusCompleted") :
                           s.status === "cancelled" ? t("admin.statusCancelled") :
                           s.status === "pending" ? t("admin.statusPending") :
                           s.status === "accepted" ? t("admin.statusAccepted") :
                           s.status === "in_progress" ? t("admin.statusInProgress") :
                           s.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground" data-testid="text-no-shipments">
                  <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">{t("admin.noOrdersFound")}</p>
                </CardContent>
              </Card>
            )}
          </div>

          <AppSettingsSection appScope="cross_platform" settingsConfig={settingsConfig} allSettings={allSettings} />
        </TabsContent>

        <TabsContent value="web_app" className="space-y-6" data-testid="tab-content-web-app">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700" data-testid="badge-web-app">
              <Globe className="w-3.5 h-3.5 mr-1" />
              Web App
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-web-app-title">{t("admin.webAppPortal")}</h2>
          </div>

          <AppKpiCards stats={statsByApp?.web_app} isLoading={statsByAppLoading} />

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 flex-wrap" data-testid="text-web-app-users-title">
              <Users className="w-4 h-4" />
              {t("admin.webAppUsers")}
            </h3>
            <AppUserManager appSource="web_app" />
          </div>

          <AppSettingsSection appScope="web_app" settingsConfig={settingsConfig} allSettings={allSettings} />
        </TabsContent>

        <TabsContent value="customer_app" className="space-y-6" data-testid="tab-content-customer-app">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="text-teal-700 dark:text-teal-400 border-teal-300 dark:border-teal-700" data-testid="badge-customer-app">
              <Smartphone className="w-3.5 h-3.5 mr-1" />
              {t("admin.customerAppTitle")}
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-customer-app-title">{t("admin.customerAppTitle")}</h2>
          </div>

          <AppKpiCards stats={statsByApp?.customer_app} isLoading={statsByAppLoading} />

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 flex-wrap" data-testid="text-customer-app-users-title">
              <Users className="w-4 h-4" />
              {t("admin.customerAppUsers")}
            </h3>
            <AppUserManager appSource="customer_app" />
          </div>

          <AppSettingsSection appScope="customer_app" settingsConfig={settingsConfig} allSettings={allSettings} />
        </TabsContent>

        <TabsContent value="driver_app" className="space-y-6" data-testid="tab-content-driver-app">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700" data-testid="badge-driver-app">
              <Car className="w-3.5 h-3.5 mr-1" />
              {t("admin.driverAppTitle")}
            </Badge>
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-driver-app-title">{t("admin.driverAppTitle")}</h2>
          </div>

          <AppKpiCards stats={statsByApp?.driver_app} isLoading={statsByAppLoading} />

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 flex-wrap" data-testid="text-driver-app-users-title">
              <Users className="w-4 h-4" />
              {t("admin.driverAppUsers")}
            </h3>
            <AppUserManager appSource="driver_app" />
          </div>

          <AppSettingsSection appScope="driver_app" settingsConfig={settingsConfig} allSettings={allSettings} />
        </TabsContent>
      </Tabs>
    </div>
  );
}