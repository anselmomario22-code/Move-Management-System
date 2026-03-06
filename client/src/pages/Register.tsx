import { useState, useEffect, useMemo } from "react";
import { useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/lib/i18n";
import { getUserCountryCode } from "@/lib/currency";
import { getRegionalConfig, applyPhoneMask, applyDocumentMask, validatePhone } from "@/lib/regional";
import { Loader2, Eye, EyeOff, ArrowLeft, UserPlus, CheckCircle2, Mail, Phone, User, Lock, FileText, Globe, LogIn, AlertCircle } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";
import { validatePassword, checkPasswordStrength, getPasswordRequirements } from "@/lib/password-validation";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";

export default function Register() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();

  const countryCode = getUserCountryCode();
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);
  const [phoneCountry, setPhoneCountry] = useState(countryCode || "BR");

  const [step, setStep] = useState<"register" | "verify" | "success">("register");

  useEffect(() => {
    if (user && step === "register") {
      setLocation("/dashboard");
    }
  }, [user, setLocation, step]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(false);
  const [whatsappCountry, setWhatsappCountry] = useState(countryCode || "BR");
  const [document, setDocument] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [emailError, setEmailError] = useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateEmailField = (value: string) => {
    if (value && !emailRegex.test(value)) {
      setEmailError(t("validation.emailInvalid"));
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);

    if (!firstName || !lastName || !email || !phone || !password) {
      toast({
        title: t("register.requiredFields"),
        description: t("register.fillAllFields"),
        variant: "destructive",
      });
      return;
    }

    if (!validateEmailField(email)) return;

    const phoneConfig = getRegionalConfig(phoneCountry);
    const phoneValidation = validatePhone(phone, phoneConfig);
    if (!phoneValidation.valid) {
      toast({
        title: t("register.error"),
        description: phoneValidation.message,
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: t("register.error"),
        description: t("register.passwordMismatch"),
        variant: "destructive",
      });
      return;
    }

    const passwordErrors = validatePassword(password, t);
    if (passwordErrors.length > 0) {
      toast({
        title: t("register.error"),
        description: passwordErrors[0],
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        body: JSON.stringify({ firstName, lastName, email, phone: getFullPhoneNumber(phone, phoneCountry), whatsapp: whatsappSameAsPhone ? getFullPhoneNumber(phone, phoneCountry) : (whatsapp ? getFullPhoneNumber(whatsapp, whatsappCountry) : undefined), password, countryCode, cpf: document }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: t("register.error"),
          description: data.message || t("register.genericError"),
          variant: "destructive",
        });
        return;
      }

      if (data.alreadyVerified) {
        setStep("success");
        return;
      }

      setStep("verify");
    } catch (err) {
      toast({
        title: t("common.error"),
        description: t("register.connectionError"),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!verificationCode || verificationCode.length !== 6) {
      toast({
        title: t("register.error"),
        description: t("register.enterCode"),
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        credentials: "include",
        body: JSON.stringify({ email, code: verificationCode, countryCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: t("register.error"),
          description: data.message || t("register.invalidCode"),
          variant: "destructive",
        });
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });

      setStep("success");
    } catch (err) {
      toast({
        title: t("common.error"),
        description: t("register.connectionError"),
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    setIsResending(true);
    try {
      const res = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        body: JSON.stringify({ email, countryCode }),
      });

      if (res.ok) {
        toast({
          title: t("register.codeSent"),
          description: t("register.newCodeSent"),
        });
      } else {
        toast({
          title: t("register.error"),
          description: t("register.resendFailed"),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: t("common.error"),
        description: t("register.connectionError"),
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  if (step === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center gap-4">
            <Link href="/">
              <img
                src={maavLogo}
                alt="MAAV Logistics"
                className="h-14 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity"
                data-testid="img-register-logo"
              />
            </Link>
          </div>

          <Card className="p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/40 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-registration-complete">
                {t("register.registrationComplete")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t("register.registrationCompleteDesc")}
              </p>
              <div className="w-full space-y-3 pt-2">
                <Link href="/login">
                  <Button className="w-full" size="lg" data-testid="button-login-now">
                    <LogIn className="w-4 h-4 mr-2" />
                    {t("register.loginNow")}
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="w-full" data-testid="button-back-home">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    {t("register.backToHome")}
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center gap-4">
            <Link href="/">
              <img
                src={maavLogo}
                alt="MAAV Logistics"
                className="h-14 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity"
                data-testid="img-register-logo"
              />
            </Link>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-verify-title">
                {t("register.verifyTitle")}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {t("register.verifySubtitle")}
              </p>
              <p className="text-sm font-medium text-primary mt-2" data-testid="text-verify-email">
                {email}
              </p>
            </div>
          </div>

          <Card className="p-6">
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">{t("register.verificationCode")}</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  data-testid="input-verification-code"
                  className="text-center text-2xl tracking-[0.5em] font-mono"
                  maxLength={6}
                  autoFocus
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isVerifying || verificationCode.length !== 6}
                data-testid="button-verify-submit"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("register.verifying")}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    {t("register.verifyButton")}
                  </>
                )}
              </Button>
            </form>

            <div className="mt-4 pt-4 border-t border-border text-center">
              <p className="text-sm text-muted-foreground mb-2">
                {t("register.noCodeReceived")}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleResendCode}
                disabled={isResending}
                data-testid="button-resend-code"
              >
                {isResending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("register.resending")}
                  </>
                ) : (
                  t("register.resendCode")
                )}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-4">
          <Link href="/">
            <img
              src={maavLogo}
              alt="MAAV Logistics"
              className="h-14 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity"
              data-testid="img-register-logo"
            />
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <UserPlus className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="text-register-title">
              {t("register.title")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t("register.subtitle")}
            </p>
          </div>
        </div>

        <Card className="p-6 border-t-4 border-t-primary">
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t("register.firstName")}</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="firstName"
                    type="text"
                    placeholder={t("register.firstNamePlaceholder")}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    data-testid="input-register-firstname"
                    className="pl-9"
                    autoFocus
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{t("register.lastName")}</Label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder={t("register.lastNamePlaceholder")}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  data-testid="input-register-lastname"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("register.email")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder={t("register.emailPlaceholder")}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
                  onBlur={() => validateEmailField(email)}
                  data-testid="input-register-email"
                  autoComplete="email"
                  className={`pl-9${emailError ? " border-destructive" : ""}`}
                />
              </div>
              {emailError && (
                <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{emailError}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                {t("register.phone")}
              </Label>
              <PhoneCountrySelector
                selectedCountry={phoneCountry}
                onCountryChange={setPhoneCountry}
                phone={phone}
                onPhoneChange={setPhone}
                data-testid="input-register-phone"
                showValidation={formSubmitted}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t("register.whatsapp")}</Label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whatsappSameAsPhone}
                    onChange={(e) => {
                      setWhatsappSameAsPhone(e.target.checked);
                      if (e.target.checked) {
                        setWhatsapp(phone);
                        setWhatsappCountry(phoneCountry);
                      }
                    }}
                    className="rounded border-border"
                    data-testid="checkbox-whatsapp-same"
                  />
                  <span className="text-xs text-muted-foreground">{t("register.sameAsPhone")}</span>
                </label>
              </div>
              {!whatsappSameAsPhone && (
                <PhoneCountrySelector
                  selectedCountry={whatsappCountry}
                  onCountryChange={setWhatsappCountry}
                  phone={whatsapp}
                  onPhoneChange={setWhatsapp}
                  data-testid="input-register-whatsapp"
                />
              )}
              {whatsappSameAsPhone && (
                <p className="text-xs text-muted-foreground italic">{phone ? getFullPhoneNumber(phone, phoneCountry) : "—"}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="document">{regional.documentLabel}</Label>
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="document"
                  type="text"
                  placeholder={regional.documentPlaceholder}
                  value={document}
                  onChange={(e) => setDocument(applyDocumentMask(e.target.value, regional))}
                  data-testid="input-register-document"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
              <Globe className="w-3 h-3 flex-shrink-0" />
              <span data-testid="text-detected-country">
                {t("register.detectedLocation")}: {regional.countryName}
              </span>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("register.password")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("register.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-register-password"
                  autoComplete="new-password"
                  className="pl-9 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-register-password"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
              {password && (
                <div className="space-y-1.5 pt-1" data-testid="password-strength-indicator">
                  {(() => {
                    const { met } = checkPasswordStrength(password);
                    const requirements = getPasswordRequirements(t);
                    return requirements.map((req: string, i: number) => (
                      <div key={i} className={`flex items-center gap-2 text-xs ${met[i] ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                        <CheckCircle2 className={`w-3 h-3 flex-shrink-0 ${met[i] ? 'opacity-100' : 'opacity-30'}`} />
                        <span>{req}</span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">{t("register.confirmPassword")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("register.confirmPasswordPlaceholder")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  data-testid="input-register-confirm-password"
                  autoComplete="new-password"
                  className="pl-9"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isLoading}
              data-testid="button-register-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("register.creating")}
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  {t("register.createAccount")}
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center">
            <p className="text-sm text-muted-foreground">
              {t("register.alreadyHaveAccount")}
            </p>
            <Link href="/login">
              <Button
                variant="outline"
                className="w-full mt-3"
                data-testid="link-go-to-login"
              >
                {t("register.goToLogin")}
              </Button>
            </Link>
          </div>
        </Card>

        <div className="text-center">
          <Button variant="ghost" size="sm" data-testid="button-back-home" className="gap-1.5" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4" />
            {t("common.backToHomePage")}
          </Button>
        </div>
      </div>
    </div>
  );
}
