import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowLeftRight, Truck, LayoutDashboard } from "lucide-react";
import { useProfile } from "@/hooks/use-profiles";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";

interface RoleSwitchBannerProps {
  currentRole: "customer" | "driver";
}

export function RoleSwitchBanner({ currentRole }: RoleSwitchBannerProps) {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();

  const switchRole = useMutation({
    mutationFn: async (activeRole: "customer" | "driver") => {
      return apiRequest(api.profiles.switchRole.method, api.profiles.switchRole.path, { activeRole });
    },
    onSuccess: async (res: any) => {
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: `${t("nav.switchTo")} ${data.activeRole === "driver" ? t("nav.driver") : t("nav.customer")}`,
        description: data.activeRole === "driver" ? t("driver.switchedToDriver") : t("driver.switchedToCustomer"),
      });
      setLocation(data.activeRole === "driver" ? "/driver" : "/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: t("driver.cannotSwitch"),
        description: error.message || "",
        variant: "destructive",
      });
    },
  });

  if (!profile) return null;

  const canSwitchToDriver = profile.role === "driver" ||
    (profile.canBeDriver && profile.verificationStatus === "approved");
  const canSwitchToCustomer = profile.role === "customer" || profile.role === "driver" || !!profile.canBeDriver;

  const showBanner = currentRole === "customer" ? canSwitchToDriver : canSwitchToCustomer;

  if (!showBanner) return null;

  const targetRole = currentRole === "customer" ? "driver" : "customer";
  const bannerText = currentRole === "customer" ? t("driver.youHaveDualRole") : t("customer.youHaveDualRole");
  const buttonText = currentRole === "customer" ? t("driver.switchToDriverArea") : t("driver.switchToCustomerArea");
  const TargetIcon = currentRole === "customer" ? Truck : LayoutDashboard;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-primary/5 border border-primary/15" data-testid="role-switch-banner">
      <div className="flex items-center gap-2 min-w-0">
        <ArrowLeftRight className="w-4 h-4 text-primary shrink-0" />
        <span className="text-sm text-foreground truncate">{bannerText}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => switchRole.mutate(targetRole)}
        disabled={switchRole.isPending}
        className="shrink-0 gap-1.5 border-primary/30 text-primary"
        data-testid="button-switch-area"
      >
        <TargetIcon className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{buttonText}</span>
        <span className="sm:hidden">{t("nav.switchTo")} {currentRole === "customer" ? t("nav.driver") : t("nav.customer")}</span>
      </Button>
    </div>
  );
}
