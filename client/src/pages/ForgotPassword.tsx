import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { validatePassword, getPasswordRequirements, checkPasswordStrength } from "@/lib/password-validation";
import { Loader2, Eye, EyeOff, ArrowLeft, Mail, KeyRound, Check, X, AlertCircle } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

  const passwordStrength = checkPasswordStrength(newPassword);
  const requirements = getPasswordRequirements(t);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      toast({
        title: t("forgotPassword.requiredEmail"),
        description: t("forgotPassword.enterEmail"),
        variant: "destructive",
      });
      return;
    }

    if (!validateEmail(email)) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en",
        },
        body: JSON.stringify({
          email,
          countryCode: localStorage.getItem("detectedCountry") || undefined,
        }),
      });

      const data = await res.json();

      toast({
        title: t("forgotPassword.codeSentTitle"),
        description: t("forgotPassword.codeSentDesc"),
      });

      setStep("code");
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!code || !newPassword) {
      toast({
        title: t("forgotPassword.requiredFields"),
        description: t("forgotPassword.fillAllFields"),
        variant: "destructive",
      });
      return;
    }

    const passwordErrors = validatePassword(newPassword, t);
    if (passwordErrors.length > 0) {
      toast({
        title: t("forgotPassword.weakPassword"),
        description: passwordErrors[0],
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: t("forgotPassword.passwordMismatch"),
        description: t("forgotPassword.passwordMismatchDesc"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en",
        },
        body: JSON.stringify({ email, code, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: t("forgotPassword.errorTitle"),
          description: data.message || t("forgotPassword.invalidCode"),
          variant: "destructive",
        });
        return;
      }

      toast({
        title: t("forgotPassword.successTitle"),
        description: t("forgotPassword.successDesc"),
      });

      setLocation("/login");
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
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-4">
          <Link href="/">
            <img
              src={maavLogo}
              alt="MAAV Logistics"
              className="h-14 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity"
              data-testid="img-forgot-logo"
            />
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <KeyRound className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-forgot-title">
                {t("forgotPassword.title")}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              {step === "email" ? t("forgotPassword.subtitle") : t("forgotPassword.codeSubtitle")}
            </p>
          </div>
        </div>

        {step === "email" ? (
          <Card className="p-6 border-t-4 border-t-primary">
            <form onSubmit={handleRequestCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">{t("login.email")}</Label>
                <div className="relative">
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder={t("login.emailPlaceholder")}
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
                    onBlur={() => validateEmail(email)}
                    data-testid="input-forgot-email"
                    autoComplete="email"
                    autoFocus
                    className={`pl-10${emailError ? " border-destructive" : ""}`}
                  />
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                </div>
                {emailError && (
                  <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{emailError}</span>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                data-testid="button-forgot-submit"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("forgotPassword.sending")}
                  </>
                ) : (
                  t("forgotPassword.sendCode")
                )}
              </Button>
            </form>
          </Card>
        ) : (
          <Card className="p-6 border-t-4 border-t-primary">
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-code">{t("forgotPassword.codeLabel")}</Label>
                <Input
                  id="reset-code"
                  type="text"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  data-testid="input-reset-code"
                  autoFocus
                  className="text-center text-2xl tracking-widest font-mono"
                  maxLength={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-password">{t("forgotPassword.newPassword")}</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("forgotPassword.newPasswordPlaceholder")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    data-testid="input-new-password"
                    autoComplete="new-password"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="button-toggle-new-password"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {newPassword && (
                <div className="space-y-1.5">
                  {requirements.map((req, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      {passwordStrength.met[idx] ? (
                        <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      )}
                      <span className={passwordStrength.met[idx] ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                        {req}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="confirm-password">{t("forgotPassword.confirmPassword")}</Label>
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("forgotPassword.confirmPasswordPlaceholder")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  data-testid="input-confirm-password"
                  autoComplete="new-password"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                data-testid="button-reset-submit"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("forgotPassword.resetting")}
                  </>
                ) : (
                  t("forgotPassword.resetPassword")
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setStep("email")}
                data-testid="button-back-to-email"
              >
                {t("forgotPassword.tryDifferentEmail")}
              </Button>
            </form>
          </Card>
        )}

        <div className="text-center">
          <Button variant="ghost" size="sm" data-testid="button-back-login" className="gap-1.5" onClick={() => setLocation("/login")}>
            <ArrowLeft className="w-4 h-4" />
            {t("forgotPassword.backToLogin")}
          </Button>
        </div>
      </div>
    </div>
  );
}
