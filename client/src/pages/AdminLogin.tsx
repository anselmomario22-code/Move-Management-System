import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useTranslation } from "@/lib/i18n";
import { Loader2, Eye, EyeOff, ArrowLeft, Shield, AlertCircle } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();

  useEffect(() => {
    if (user && profile?.role === 'admin') {
      setLocation("/admin");
    }
  }, [user, profile, setLocation]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateEmail = (value: string) => {
    if (value && !emailRegex.test(value)) {
      setEmailError("E-mail inválido - deve conter @");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast({
        title: t("login.requiredFields"),
        description: t("login.fillEmailPassword"),
        variant: "destructive",
      });
      return;
    }

    if (!validateEmail(email)) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: t("login.error"),
          description: data.message || t("login.invalidCredentials"),
          variant: "destructive",
        });
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });

      toast({
        title: t("login.adminWelcome"),
        description: t("login.adminSuccess"),
      });

      setLocation("/admin");
    } catch (err) {
      toast({
        title: t("common.error"),
        description: t("login.connectionError"),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-4">
          <Link href="/">
            <img
              src={maavLogo}
              alt="MAAV Logistics"
              className="h-14 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity"
              data-testid="img-admin-login-logo"
            />
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Shield className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-admin-login-title">
                {t("login.adminPanel")}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              {t("login.adminSubtitle")}
            </p>
          </div>
        </div>

        <Card className="p-6 border-t-4 border-t-primary">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">{t("login.email")}</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@maav.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
                onBlur={() => validateEmail(email)}
                data-testid="input-admin-email"
                autoComplete="email"
                autoFocus
                className={emailError ? "border-destructive" : ""}
              />
              {emailError && (
                <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{emailError}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-password">{t("login.password")}</Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("login.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-admin-password"
                  autoComplete="current-password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-admin-password"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-admin-login-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("login.signingIn")}
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  {t("login.signInAsAdmin")}
                </>
              )}
            </Button>

            <div className="text-center">
              <Link href="/forgot-password">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary" data-testid="link-admin-forgot-password">
                  {t("forgotPassword.link")}
                </Button>
              </Link>
            </div>
          </form>
        </Card>

        <div className="text-center">
          <Button variant="ghost" size="sm" data-testid="button-back-home-admin" className="gap-1.5" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4" />
            {t("common.backToHomePage")}
          </Button>
        </div>
      </div>
    </div>
  );
}
