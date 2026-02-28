import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/lib/i18n";
import { Loader2, Eye, EyeOff, ArrowLeft, Truck, AlertCircle } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";

export default function DriverLogin() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      setLocation("/driver-dashboard");
    }
  }, [user, setLocation]);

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
      const res = await fetch("/api/auth/login-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        credentials: "include",
        body: JSON.stringify({ email, password, loginType: "driver" }),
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
      await queryClient.refetchQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.refetchQueries({ queryKey: ["/api/profiles/me"] });

      toast({
        title: t("login.welcome"),
        description: t("login.success"),
      });

      if (data.role === "customer") {
        setLocation("/dashboard");
      } else if (data.role === "admin") {
        setLocation("/admin");
      } else {
        setLocation("/driver-dashboard");
      }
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
              data-testid="img-driver-login-logo"
            />
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
              <Truck className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-driver-login-title">
                {t("driverLogin.title")}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {t("driverLogin.subtitle")}
            </p>
          </div>
        </div>

        <Card className="p-6 border-t-4 border-t-primary">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("login.email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t("login.emailPlaceholder")}
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
                onBlur={() => validateEmail(email)}
                data-testid="input-driver-login-email"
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
              <Label htmlFor="password">{t("login.password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("login.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-driver-login-password"
                  autoComplete="current-password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-driver-password"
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
              data-testid="button-driver-login-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("login.signingIn")}
                </>
              ) : (
                t("login.submit")
              )}
            </Button>

            <div className="text-center">
              <Link href="/forgot-password">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary" data-testid="link-driver-forgot-password">
                  {t("forgotPassword.link")}
                </Button>
              </Link>
            </div>
          </form>

        </Card>

        <Card className="p-6 border-primary/20 bg-primary/5">
          <div className="text-center space-y-3">
            <p className="text-base font-semibold text-foreground">
              {t("driverLogin.noAccount")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("driverLogin.createAccountDesc")}
            </p>
            <Link href="/register-driver">
              <Button
                variant="outline"
                size="lg"
                className="w-full border-primary text-primary"
                data-testid="link-go-to-driver-register"
              >
                <Truck className="w-4 h-4 mr-2" />
                {t("driverLogin.registerHere")}
              </Button>
            </Link>
          </div>
        </Card>

        <div className="text-center">
          <Button variant="ghost" size="sm" data-testid="button-driver-back-home" className="gap-1.5" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4" />
            {t("common.backToHomePage")}
          </Button>
        </div>
      </div>
    </div>
  );
}
