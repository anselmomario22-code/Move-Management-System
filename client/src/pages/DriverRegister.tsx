import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useTranslation, tVehicleName } from "@/lib/i18n";
import { getUserCountryCode } from "@/lib/currency";
import { getRegionalConfig, applyPhoneMask, applyDocumentMask, validatePhone } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { Loader2, Eye, EyeOff, ArrowLeft, Truck, CheckCircle2, Mail, Phone, User, Lock, FileText, Camera, Upload, Car, LogIn, AlertCircle } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";
import { validatePassword, checkPasswordStrength, getPasswordRequirements } from "@/lib/password-validation";

async function uploadFilePublic(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/upload-public", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.url;
}

export default function DriverRegister() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: vehicleTypes } = useVehicleTypes();

  const countryCode = getUserCountryCode();
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);

  const [phoneCountry, setPhoneCountry] = useState(countryCode || "BR");
  const [step, setStep] = useState<"register" | "verify" | "success">("register");

  useEffect(() => {
    if (user && step === "register") {
      setLocation("/driver");
    }
  }, [user, setLocation, step]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [driverDocument, setDriverDocument] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [vehicleTypeId, setVehicleTypeId] = useState("");
  const [driverLicenseUrl, setDriverLicenseUrl] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [vehicleRegistrationUrl, setVehicleRegistrationUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadedNames, setUploadedNames] = useState<Record<string, string>>({});

  const licenseInputRef = useRef<HTMLInputElement>(null);
  const licenseCameraRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photoCameraRef = useRef<HTMLInputElement>(null);
  const vehicleDocInputRef = useRef<HTMLInputElement>(null);
  const vehicleDocCameraRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (
    field: "driverLicenseUrl" | "profilePhotoUrl" | "vehicleRegistrationUrl",
    file: File,
  ) => {
    setUploading((prev) => ({ ...prev, [field]: true }));
    try {
      const url = await uploadFilePublic(file);
      if (field === "driverLicenseUrl") setDriverLicenseUrl(url);
      else if (field === "profilePhotoUrl") setProfilePhotoUrl(url);
      else setVehicleRegistrationUrl(url);
      setUploadedNames((prev) => ({ ...prev, [field]: file.name }));
      toast({ title: t("driverRegister.uploadPhoto") });
    } catch {
      toast({
        title: t("common.error"),
        description: t("common.tryAgain"),
        variant: "destructive",
      });
    } finally {
      setUploading((prev) => ({ ...prev, [field]: false }));
    }
  };

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [emailError, setEmailError] = useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateEmailField = (value: string) => {
    if (value && !emailRegex.test(value)) {
      setEmailError("E-mail inválido - deve conter @");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);

    if (!firstName || !lastName || !email || !phone || !password || !vehicleTypeId || !driverLicenseUrl || !profilePhotoUrl || !vehicleRegistrationUrl) {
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
      const res = await fetch("/api/auth/register-driver", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("language") || navigator.language || "en" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          password,
          phone: getFullPhoneNumber(phone, phoneCountry),
          cpf: driverDocument,
          vehicleTypeId: parseInt(vehicleTypeId),
          driverLicenseUrl,
          vehicleRegistrationUrl,
          profilePhotoUrl,
          countryCode,
        }),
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
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("language") || navigator.language || "en" },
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
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("language") || navigator.language || "en" },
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
                data-testid="img-driver-register-logo"
              />
            </Link>
          </div>

          <Card className="p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/40 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-registration-complete">
                {t("register.driverRegistrationComplete")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t("register.driverRegistrationCompleteDesc")}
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
                data-testid="img-driver-register-logo"
              />
            </Link>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-driver-verify-title">
                {t("register.verifyTitle")}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {t("register.verifySubtitle")}
              </p>
              <p className="text-sm font-medium text-primary mt-2" data-testid="text-driver-verify-email">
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
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  data-testid="input-driver-verification-code"
                  className="text-center text-2xl tracking-[0.5em] font-mono"
                  maxLength={6}
                  autoFocus
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isVerifying || verificationCode.length !== 6}
                data-testid="button-driver-verify-submit"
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
                data-testid="button-driver-resend-code"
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
              data-testid="img-driver-register-logo"
            />
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Truck className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="text-driver-register-title">
              {t("driverRegister.title")}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t("driverRegister.subtitle")}
            </p>
          </div>
        </div>

        <Card className="p-6 border-t-4 border-t-primary">
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {t("driverRegister.personalInfo")}
              </p>
            </div>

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
                    data-testid="input-driver-firstname"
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
                  data-testid="input-driver-lastname"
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
                  data-testid="input-driver-email"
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
                data-testid="input-driver-phone"
                showValidation={formSubmitted}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="driverDocument">{regional.documentLabel}</Label>
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="driverDocument"
                  type="text"
                  placeholder={regional.documentPlaceholder}
                  value={driverDocument}
                  onChange={(e) => setDriverDocument(applyDocumentMask(e.target.value, regional))}
                  data-testid="input-driver-document"
                  className="pl-9"
                />
              </div>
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
                  data-testid="input-driver-password"
                  autoComplete="new-password"
                  className="pl-9 pr-10"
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
              {password && (
                <div className="space-y-1.5 pt-1" data-testid="driver-password-strength-indicator">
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
                  data-testid="input-driver-confirm-password"
                  autoComplete="new-password"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="pt-2 space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5" />
                {t("driverRegister.vehicleType")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicleType">{t("driverRegister.vehicleType")}</Label>
              <Select value={vehicleTypeId} onValueChange={setVehicleTypeId}>
                <SelectTrigger data-testid="select-driver-vehicle-type">
                  <SelectValue placeholder={t("driverRegister.selectVehicle")} />
                </SelectTrigger>
                <SelectContent>
                  {vehicleTypes?.map((vt: any) => (
                    <SelectItem key={vt.id} value={String(vt.id)}>
                      {tVehicleName(vt.type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="pt-2 space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                {t("driverRegister.documents")}
              </p>
            </div>

            <input
              ref={licenseInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("driverLicenseUrl", file);
              }}
            />
            <input
              ref={licenseCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("driverLicenseUrl", file);
              }}
            />
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("profilePhotoUrl", file);
              }}
            />
            <input
              ref={photoCameraRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("profilePhotoUrl", file);
              }}
            />
            <input
              ref={vehicleDocInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("vehicleRegistrationUrl", file);
              }}
            />
            <input
              ref={vehicleDocCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload("vehicleRegistrationUrl", file);
              }}
            />

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>{t("driverRegister.driverLicense")}</Label>
                {driverLicenseUrl ? (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="text-sm text-green-700 dark:text-green-400 truncate">
                      {uploadedNames.driverLicenseUrl || t("driverRegister.driverLicense")}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 justify-center gap-2"
                      onClick={() => licenseInputRef.current?.click()}
                      disabled={uploading.driverLicenseUrl}
                      data-testid="button-upload-license"
                    >
                      {uploading.driverLicenseUrl ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      {t("driverRegister.chooseFile")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-center gap-2"
                      onClick={() => licenseCameraRef.current?.click()}
                      disabled={uploading.driverLicenseUrl}
                      data-testid="button-camera-license"
                    >
                      <Camera className="w-4 h-4" />
                      {t("driverRegister.takePhoto")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>{t("driverRegister.personalPhoto")}</Label>
                {profilePhotoUrl ? (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="text-sm text-green-700 dark:text-green-400 truncate">
                      {uploadedNames.profilePhotoUrl || t("driverRegister.personalPhoto")}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 justify-center gap-2"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={uploading.profilePhotoUrl}
                      data-testid="button-upload-photo"
                    >
                      {uploading.profilePhotoUrl ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      {t("driverRegister.chooseFile")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-center gap-2"
                      onClick={() => photoCameraRef.current?.click()}
                      disabled={uploading.profilePhotoUrl}
                      data-testid="button-camera-photo"
                    >
                      <Camera className="w-4 h-4" />
                      {t("driverRegister.takePhoto")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>{t("driverRegister.vehicleDoc")}</Label>
                {vehicleRegistrationUrl ? (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="text-sm text-green-700 dark:text-green-400 truncate">
                      {uploadedNames.vehicleRegistrationUrl || t("driverRegister.vehicleDoc")}
                    </span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 justify-center gap-2"
                      onClick={() => vehicleDocInputRef.current?.click()}
                      disabled={uploading.vehicleRegistrationUrl}
                      data-testid="button-upload-vehicle-doc"
                    >
                      {uploading.vehicleRegistrationUrl ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      {t("driverRegister.chooseFile")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-center gap-2"
                      onClick={() => vehicleDocCameraRef.current?.click()}
                      disabled={uploading.vehicleRegistrationUrl}
                      data-testid="button-camera-vehicle-doc"
                    >
                      <Camera className="w-4 h-4" />
                      {t("driverRegister.takePhoto")}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isLoading}
              data-testid="button-driver-register-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("driverRegister.creating")}
                </>
              ) : (
                <>
                  <Truck className="w-4 h-4 mr-2" />
                  {t("driverRegister.createAccount")}
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center">
            <p className="text-sm text-muted-foreground">
              {t("driverRegister.alreadyRegistered")}
            </p>
            <Link href="/login-driver">
              <Button
                variant="outline"
                className="w-full mt-3"
                data-testid="link-go-to-driver-login"
              >
                {t("driverRegister.loginHere")}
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
