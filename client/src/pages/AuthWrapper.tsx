import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Mail, Shield, LogOut } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Onboarding from "./Onboarding";
import { useEffect } from "react";
import { useTranslation } from "@/lib/i18n";

export function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { user, isLoading: authLoading, logout } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [location, setLocation] = useLocation();

  const { data: invitationCheck, isLoading: invitationLoading } = useQuery<{
    invited: boolean;
    alreadyRegistered?: boolean;
    invitation?: { role: string };
  }>({
    queryKey: ["/api/invitations/check"],
    enabled: !!user && !profile,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/");
    }
  }, [authLoading, user, setLocation]);

  useEffect(() => {
    if (location === "/" && profile) {
      if (profile.role === "admin") setLocation("/admin");
      else if (profile.role === "customer") setLocation("/dashboard");
      else if (profile.role === "driver") setLocation("/driver-dashboard");
    }
  }, [location, profile, setLocation]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user && !profile) {
    if (invitationLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      );
    }

    if (!invitationCheck?.invited) {
      return (
        <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto">
                <Mail className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold" data-testid="text-invitation-required">{t("auth.invitationRequired")}</h2>
              <p className="text-muted-foreground text-sm">
                {t("auth.inviteOnly")}
              </p>
              <p className="text-muted-foreground text-xs">
                {t("auth.loggedInAs")} <span className="font-medium">{user.email}</span>
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => logout()}
                  data-testid="button-logout-invitation"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {t("auth.logOut")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return <Onboarding />;
  }

  return <>{children}</>;
}
