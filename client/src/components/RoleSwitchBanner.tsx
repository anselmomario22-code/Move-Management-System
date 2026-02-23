import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Truck, LayoutDashboard, Shield, ArrowLeftRight } from "lucide-react";
import { useProfile } from "@/hooks/use-profiles";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";

interface RoleSwitchBannerProps {
  currentRole: "customer" | "driver" | "admin";
  stayOnPage?: boolean;
}

const roleConfig = {
  customer: {
    icon: LayoutDashboard,
    path: "/dashboard",
    labelKey: "role.customer" as const,
    switchedKey: "driver.switchedToCustomer" as const,
  },
  driver: {
    icon: Truck,
    path: "/driver-dashboard",
    labelKey: "role.driver" as const,
    switchedKey: "driver.switchedToDriver" as const,
  },
  admin: {
    icon: Shield,
    path: "/admin",
    labelKey: "role.admin" as const,
    switchedKey: "driver.switchedToAdmin" as const,
  },
};

export function RoleSwitchBanner({ currentRole, stayOnPage }: RoleSwitchBannerProps) {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();

  const { data: rolesData } = useQuery<{ roles: Array<{ role: string; profileId: number; verificationStatus: string; adminLevel: string | null }> }>({
    queryKey: ["/api/profiles/roles"],
    enabled: !!profile,
  });

  const switchRole = useMutation({
    mutationFn: async (activeRole: string) => {
      return apiRequest(api.profiles.switchRole.method, api.profiles.switchRole.path, { activeRole });
    },
    onSuccess: async (_res: any, activeRole: string) => {
      await queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      await queryClient.invalidateQueries({ queryKey: ["/api/profiles/roles"] });
      await queryClient.refetchQueries({ queryKey: [api.profiles.me.path] });
      await queryClient.refetchQueries({ queryKey: ["/api/profiles/roles"] });
      const config = roleConfig[activeRole as keyof typeof roleConfig];
      toast({
        title: `${t("nav.switchTo")} ${t(config.labelKey)}`,
        description: t(config.switchedKey),
      });
      if (!stayOnPage) {
        setLocation(config.path);
      }
    },
    onError: (error: Error) => {
      toast({
        title: t("driver.cannotSwitch"),
        description: error.message || "",
        variant: "destructive",
      });
    },
  });

  if (!profile || !rolesData) return null;

  const availableRoles = rolesData.roles
    .filter(r => r.role !== currentRole);

  if (availableRoles.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-primary/5 border border-primary/15" data-testid="role-switch-banner">
      <div className="flex items-center gap-2 min-w-0">
        <ArrowLeftRight className="w-4 h-4 text-primary shrink-0" />
        <span className="text-sm text-foreground truncate">
          {availableRoles.length > 1 ? t("admin.youHaveMultiRole") : (
            currentRole === "customer" ? t("driver.youHaveDualRole") :
            currentRole === "driver" ? t("customer.youHaveDualRole") :
            t("admin.youHaveMultiRole")
          )}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {availableRoles.map((r) => {
          const config = roleConfig[r.role as keyof typeof roleConfig];
          if (!config) return null;
          const Icon = config.icon;
          return (
            <Button
              key={r.role}
              variant="outline"
              size="sm"
              onClick={() => switchRole.mutate(r.role)}
              disabled={switchRole.isPending}
              className="gap-1.5 border-primary/30 text-primary"
              data-testid={`button-switch-to-${r.role}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(config.labelKey)}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
