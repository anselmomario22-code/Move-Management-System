import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Settings,
  Loader2,
  Save,
  Truck,
  Users,
  DollarSign,
  Globe,
  Shield,
  MapPin,
  Bell,
  Smartphone,
  Monitor,
  Car,
} from "lucide-react";
import type { PlatformSetting } from "@shared/schema";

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
  category: "general" | "driver" | "customer" | "payment";
}

export default function AdminSettings() {
  const { toast } = useToast();
  const { t } = useTranslation();

  const settingsConfig: SettingConfig[] = [
    {
      key: "platform_name",
      label: t("admin.platformName"),
      description: t("admin.platformNameDesc"),
      type: "text",
      defaultValue: "MAAV Logistics",
      appScope: "cross_platform",
      category: "general",
    },
    {
      key: "support_email",
      label: t("admin.supportEmail"),
      description: t("admin.supportEmailDesc"),
      type: "text",
      defaultValue: "support@maav.com",
      appScope: "cross_platform",
      category: "general",
    },
    {
      key: "support_phone",
      label: t("admin.supportPhone"),
      description: t("admin.supportPhoneDesc"),
      type: "text",
      defaultValue: "",
      appScope: "cross_platform",
      category: "general",
    },
    {
      key: "default_currency",
      label: t("admin.defaultCurrency"),
      description: t("admin.defaultCurrencyDesc"),
      type: "text",
      defaultValue: "BRL",
      appScope: "cross_platform",
      category: "general",
    },
    {
      key: "maintenance_mode",
      label: t("admin.maintenanceMode"),
      description: t("admin.maintenanceModeDesc"),
      type: "boolean",
      defaultValue: "false",
      appScope: "cross_platform",
      category: "general",
    },
    {
      key: "max_job_distance_km",
      label: t("admin.maxJobDistance"),
      description: t("admin.maxJobDistanceDesc"),
      type: "number",
      defaultValue: "100",
      min: 1,
      max: 5000,
      unit: "km",
      appScope: "driver_app",
      category: "driver",
    },
    {
      key: "driver_commission_percentage",
      label: t("admin.settingDriverCommission"),
      description: t("admin.settingDriverCommissionDesc"),
      type: "number",
      defaultValue: "80",
      min: 1,
      max: 100,
      unit: "%",
      appScope: "cross_platform",
      category: "driver",
    },
    {
      key: "min_driver_rating",
      label: t("admin.minDriverRating"),
      description: t("admin.minDriverRatingDesc"),
      type: "number",
      defaultValue: "3.5",
      min: 1,
      max: 5,
      appScope: "driver_app",
      category: "driver",
    },
    {
      key: "max_active_jobs_per_driver",
      label: t("admin.maxActiveJobs"),
      description: t("admin.maxActiveJobsDesc"),
      type: "number",
      defaultValue: "3",
      min: 1,
      max: 20,
      appScope: "driver_app",
      category: "driver",
    },
    {
      key: "auto_approve_drivers",
      label: t("admin.autoApproveDrivers"),
      description: t("admin.autoApproveDriversDesc"),
      type: "boolean",
      defaultValue: "false",
      appScope: "driver_app",
      category: "driver",
    },
    {
      key: "require_driver_documents",
      label: t("admin.requireDocuments"),
      description: t("admin.requireDocumentsDesc"),
      type: "boolean",
      defaultValue: "true",
      appScope: "driver_app",
      category: "driver",
    },
    {
      key: "cargo_insurance_percentage",
      label: t("admin.cargoInsurancePercentage"),
      description: t("admin.cargoInsurancePercentageDesc"),
      type: "number",
      defaultValue: "0",
      min: 0,
      max: 100,
      unit: "%",
      appScope: "cross_platform",
      category: "payment",
    },
    {
      key: "cancellation_fee_percentage",
      label: t("admin.settingCancellationFee"),
      description: t("admin.settingCancellationFeeDesc"),
      type: "number",
      defaultValue: "5",
      min: 0,
      max: 100,
      unit: "%",
      appScope: "cross_platform",
      category: "payment",
    },
    {
      key: "cancellation_grace_period_minutes",
      label: t("admin.cancellationGracePeriod"),
      description: t("admin.cancellationGracePeriodDesc"),
      type: "number",
      defaultValue: "30",
      min: 0,
      max: 1440,
      unit: "min",
      appScope: "cross_platform",
      category: "payment",
    },
    {
      key: "enable_tipping",
      label: t("admin.enableTipping"),
      description: t("admin.enableTippingDesc"),
      type: "boolean",
      defaultValue: "true",
      appScope: "customer_app",
      category: "payment",
    },
    {
      key: "max_active_bookings_per_customer",
      label: t("admin.customerMaxActiveBookings"),
      description: t("admin.customerMaxActiveBookingsDesc"),
      type: "number",
      defaultValue: "5",
      min: 1,
      max: 50,
      appScope: "customer_app",
      category: "customer",
    },
    {
      key: "enable_customer_ratings",
      label: t("admin.enableRatings"),
      description: t("admin.enableRatingsDesc"),
      type: "boolean",
      defaultValue: "true",
      appScope: "customer_app",
      category: "customer",
    },
    {
      key: "allow_guest_booking",
      label: t("admin.allowGuestBooking"),
      description: t("admin.allowGuestBookingDesc"),
      type: "boolean",
      defaultValue: "false",
      appScope: "customer_app",
      category: "customer",
    },
  ];

  const { data: allSettings, isLoading } = useQuery<PlatformSetting[]>({
    queryKey: ["/api/settings"],
    staleTime: 5000,
  });

  const [localValues, setLocalValues] = useState<Record<string, string>>({});
  const [pendingChanges, setPendingChanges] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (allSettings) {
      const values: Record<string, string> = {};
      allSettings.forEach((s) => {
        values[s.key] = s.value;
      });
      settingsConfig.forEach((config) => {
        if (!values[config.key]) {
          values[config.key] = config.defaultValue;
        }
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
      toast({
        title: t("admin.settingUpdateFailed"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  function handleValueChange(key: string, value: string) {
    setLocalValues((prev) => ({ ...prev, [key]: value }));
    setPendingChanges((prev) => new Set(prev).add(key));
  }

  function handleSave(key: string) {
    const value = localValues[key];
    if (value !== undefined) {
      updateSettingMutation.mutate({ key, value });
    }
  }

  function handleSaveAll() {
    pendingChanges.forEach((key) => {
      const value = localValues[key];
      if (value !== undefined) {
        updateSettingMutation.mutate({ key, value });
      }
    });
  }

  const getScopeIcon = (scope: string) => {
    switch (scope) {
      case "web_app": return <Monitor className="h-3.5 w-3.5" />;
      case "customer_app": return <Smartphone className="h-3.5 w-3.5" />;
      case "driver_app": return <Car className="h-3.5 w-3.5" />;
      default: return <Globe className="h-3.5 w-3.5" />;
    }
  };

  const getScopeLabel = (scope: string) => {
    switch (scope) {
      case "web_app": return t("admin.sourceWebApp");
      case "customer_app": return t("admin.sourceCustomerApp");
      case "driver_app": return t("admin.sourceDriverApp");
      default: return t("admin.crossPlatform");
    }
  };

  const getScopeColor = (scope: string) => {
    switch (scope) {
      case "web_app": return "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700";
      case "customer_app": return "text-teal-600 border-teal-300 dark:text-teal-400 dark:border-teal-700";
      case "driver_app": return "text-orange-600 border-orange-300 dark:text-orange-400 dark:border-orange-700";
      default: return "text-purple-600 border-purple-300 dark:text-purple-400 dark:border-purple-700";
    }
  };

  function renderSetting(config: SettingConfig) {
    const currentValue = localValues[config.key] ?? config.defaultValue;
    const hasChange = pendingChanges.has(config.key);

    return (
      <div
        key={config.key}
        className="flex flex-col sm:flex-row sm:items-start gap-3 p-4 rounded-lg border bg-card"
        data-testid={`setting-${config.key}`}
      >
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Label className="text-sm font-medium">{config.label}</Label>
            <Badge variant="outline" className={`text-[10px] gap-1 ${getScopeColor(config.appScope)}`}>
              {getScopeIcon(config.appScope)}
              {getScopeLabel(config.appScope)}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {config.type === "boolean" ? (
            <div className="flex items-center gap-2">
              <Switch
                checked={currentValue === "true"}
                onCheckedChange={(checked) =>
                  handleValueChange(config.key, String(checked))
                }
                data-testid={`switch-${config.key}`}
              />
              <span className="text-sm text-muted-foreground w-16">
                {currentValue === "true" ? t("admin.settingEnabled") : t("admin.settingDisabled")}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                type={config.type === "number" ? "number" : "text"}
                min={config.min}
                max={config.max}
                value={currentValue}
                onChange={(e) => handleValueChange(config.key, e.target.value)}
                className="w-32"
                data-testid={`input-${config.key}`}
              />
              {config.unit && (
                <span className="text-sm text-muted-foreground">{config.unit}</span>
              )}
            </div>
          )}
          <Button
            size="sm"
            variant={hasChange ? "default" : "ghost"}
            onClick={() => handleSave(config.key)}
            disabled={updateSettingMutation.isPending || !hasChange}
            data-testid={`button-save-${config.key}`}
          >
            {updateSettingMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Save className="h-3 w-3" />
            )}
          </Button>
        </div>
      </div>
    );
  }

  const categories = [
    {
      key: "general",
      title: t("admin.generalSettings"),
      icon: Settings,
      description: t("admin.settingsDescription"),
    },
    {
      key: "driver",
      title: t("admin.driverSettings"),
      icon: Truck,
      description: t("admin.driverAppSettings"),
    },
    {
      key: "customer",
      title: t("admin.customerSettings"),
      icon: Users,
      description: t("admin.customerAppSettings"),
    },
    {
      key: "payment",
      title: t("admin.paymentSettings"),
      icon: DollarSign,
      description: t("admin.paymentSettings"),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="page-admin-settings">
      <div className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-settings-title">
            {t("admin.settingsTitle")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("admin.settingsDescription")}
          </p>
        </div>
        {pendingChanges.size > 0 && (
          <Button
            onClick={handleSaveAll}
            disabled={updateSettingMutation.isPending}
            data-testid="button-save-all"
          >
            {updateSettingMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            <Save className="h-4 w-4 mr-2" />
            {t("common.save")} ({pendingChanges.size})
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="text-purple-600 border-purple-300 dark:text-purple-400 dark:border-purple-700 gap-1">
          <Globe className="h-3 w-3" />
          {t("admin.crossPlatform")}
        </Badge>
        <Badge variant="outline" className="text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700 gap-1">
          <Monitor className="h-3 w-3" />
          {t("admin.sourceWebApp")}
        </Badge>
        <Badge variant="outline" className="text-teal-600 border-teal-300 dark:text-teal-400 dark:border-teal-700 gap-1">
          <Smartphone className="h-3 w-3" />
          {t("admin.sourceCustomerApp")}
        </Badge>
        <Badge variant="outline" className="text-orange-600 border-orange-300 dark:text-orange-400 dark:border-orange-700 gap-1">
          <Car className="h-3 w-3" />
          {t("admin.sourceDriverApp")}
        </Badge>
      </div>

      {categories.map((category) => {
        const categorySettings = settingsConfig.filter(
          (s) => s.category === category.key
        );
        if (categorySettings.length === 0) return null;

        return (
          <Card key={category.key} data-testid={`card-category-${category.key}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <category.icon className="h-5 w-5 text-primary" />
                {category.title}
              </CardTitle>
              <CardDescription>{category.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {categorySettings.map((config) => renderSetting(config))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
