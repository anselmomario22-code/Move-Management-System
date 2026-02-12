import { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { Loader2, User, Building2, Camera, Save, ArrowLeft, ImageIcon, Lock, Eye, EyeOff, Check, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import { useUpload } from "@/hooks/use-upload";
import { getRegionalConfig, applyPhoneMask } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber, parsePhoneNumber } from "@/components/PhoneCountrySelector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ProfileSettings() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const { uploadFile, isUploading: isUploadingPhoto } = useUpload({
    onSuccess: async (response) => {
      try {
        await updateUserMutation.mutateAsync({ profileImageUrl: response.objectPath });
        toast({
          title: t("profile.photoUpdated"),
          description: t("profile.photoSaved"),
        });
      } catch {
        toast({
          title: t("profile.saveError"),
          description: t("profile.couldNotUpdate"),
          variant: "destructive",
        });
      }
    },
    onError: (err) => {
      toast({
        title: t("profile.saveError"),
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: t("profile.invalidFormat"), description: t("profile.selectImage"), variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: t("profile.fileTooLarge"), description: t("profile.maxFileSize"), variant: "destructive" });
      return;
    }
    await uploadFile(file);
    e.target.value = "";
  };

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");

  const [accountType, setAccountType] = useState<"person" | "company">("person");
  const [companyName, setCompanyName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [tradingName, setTradingName] = useState("");
  const [stateRegistration, setStateRegistration] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("BR");
  const [companyPhoneCountry, setCompanyPhoneCountry] = useState("BR");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const hasPassword = !!(user as any)?.hasPassword;

  const passwordChecks = [
    { label: t("validation.passwordMinLength"), met: newPassword.length >= 8 },
    { label: t("validation.passwordUppercase"), met: /[A-Z]/.test(newPassword) },
    { label: t("validation.passwordLowercase"), met: /[a-z]/.test(newPassword) },
    { label: t("validation.passwordNumber"), met: /[0-9]/.test(newPassword) },
    { label: t("validation.passwordSpecial"), met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(newPassword) },
  ];
  const allPasswordChecksMet = passwordChecks.every(c => c.met);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
      setEmail(user.email || "");
    }
  }, [user]);

  useEffect(() => {
    if (profile) {
      if (profile.phone) {
        const parsed = parsePhoneNumber(profile.phone);
        setPhoneCountry(parsed.countryCode);
        const config = getRegionalConfig(parsed.countryCode);
        setPhone(applyPhoneMask(parsed.localNumber, config));
      } else {
        setPhone("");
      }
      setBio(profile.bio || "");
      setAccountType((profile as any).accountType || "person");
      setCompanyName((profile as any).companyName || "");
      setCnpj((profile as any).cnpj || "");
      setTradingName((profile as any).tradingName || "");
      setStateRegistration((profile as any).stateRegistration || "");
      setCompanyAddress((profile as any).companyAddress || "");
      if ((profile as any).companyPhone) {
        const parsedCompany = parsePhoneNumber((profile as any).companyPhone);
        setCompanyPhoneCountry(parsedCompany.countryCode);
        const compConfig = getRegionalConfig(parsedCompany.countryCode);
        setCompanyPhone(applyPhoneMask(parsedCompany.localNumber, compConfig));
      } else {
        setCompanyPhone("");
      }
      setCompanyEmail((profile as any).companyEmail || "");
    }
  }, [profile]);

  const updateUserMutation = useMutation({
    mutationFn: async (data: { firstName?: string; lastName?: string; email?: string; profileImageUrl?: string }) => {
      return apiRequest("PATCH", "/api/users/me", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      return apiRequest("PATCH", api.profiles.update.path, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
    },
  });

  const handleSavePersonal = async () => {
    try {
      await updateUserMutation.mutateAsync({ firstName, lastName, email });
      await updateProfileMutation.mutateAsync({ phone: getFullPhoneNumber(phone, phoneCountry), bio });
      toast({
        title: t("profile.dataUpdated"),
        description: t("profile.personalSaved"),
      });
    } catch (err: any) {
      toast({
        title: t("profile.saveError"),
        description: err.message || t("profile.couldNotUpdate"),
        variant: "destructive",
      });
    }
  };

  const handleSaveCompany = async () => {
    try {
      await updateProfileMutation.mutateAsync({
        accountType,
        companyName,
        cnpj,
        tradingName,
        stateRegistration,
        companyAddress,
        companyPhone: getFullPhoneNumber(companyPhone, companyPhoneCountry),
        companyEmail,
      });
      toast({
        title: t("profile.companyUpdated"),
        description: t("profile.companySaved"),
      });
    } catch (err: any) {
      toast({
        title: t("profile.saveError"),
        description: err.message || t("profile.couldNotUpdateCompany"),
        variant: "destructive",
      });
    }
  };

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword?: string; newPassword: string }) => {
      const res = await apiRequest("POST", "/api/auth/change-password", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: t("profile.passwordChanged"),
        description: t("profile.passwordChangedDesc"),
      });
    },
    onError: (error: Error) => {
      toast({
        title: t("profile.saveError"),
        description: error.message || t("profile.passwordChangeError"),
        variant: "destructive",
      });
    },
  });

  const handleChangePassword = () => {
    if (!allPasswordChecksMet) return;
    if (!passwordsMatch) return;
    const data: { currentPassword?: string; newPassword: string } = { newPassword };
    if (hasPassword) {
      data.currentPassword = currentPassword;
    }
    changePasswordMutation.mutate(data);
  };

  const formatCnpj = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  };

  if (!user || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isSavingPersonal = updateUserMutation.isPending || updateProfileMutation.isPending;
  const isSavingCompany = updateProfileMutation.isPending;

  const roleLabel = profile?.role === "admin" ? t("profile.roleAdmin") : profile?.role === "driver" ? t("profile.roleDriver") : t("profile.roleCustomer");

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" className="gap-1.5 mb-4" data-testid="button-back-dashboard" onClick={() => setLocation("/")}>
          <ArrowLeft className="w-4 h-4" />
          {t("common.backToHomePage")}
        </Button>
        <h1 className="text-2xl font-bold text-foreground" data-testid="text-profile-title">
          {t("profile.myProfile")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("profile.manageInfo")}
        </p>
      </div>

      <div className="flex items-center gap-4 mb-8">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="relative group cursor-pointer" data-testid="button-change-photo">
              <Avatar className="h-20 w-20 border-2 border-border">
                <AvatarImage src={user.profileImageUrl || undefined} />
                <AvatarFallback className="text-xl font-bold">
                  {user.firstName?.[0]}{user.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                {isUploadingPhoto ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : (
                  <Camera className="w-6 h-6 text-white" />
                )}
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem
              onClick={() => cameraInputRef.current?.click()}
              data-testid="menu-take-photo"
            >
              <Camera className="w-4 h-4 mr-2" />
              {t("profile.takePhoto")}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => fileInputRef.current?.click()}
              data-testid="menu-upload-photo"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              {t("profile.uploadPhoto")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={handleFileSelected}
          data-testid="input-camera-capture"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelected}
          data-testid="input-file-upload"
        />
        <div>
          <h2 className="text-lg font-semibold text-foreground" data-testid="text-profile-name">
            {user.firstName} {user.lastName}
          </h2>
          <p className="text-sm text-muted-foreground" data-testid="text-profile-role">{roleLabel}</p>
          <p className="text-sm text-muted-foreground" data-testid="text-profile-email">{user.email}</p>
        </div>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="personal" className="gap-1.5" data-testid="tab-personal">
            <User className="w-4 h-4" />
            {t("profile.personalData")}
          </TabsTrigger>
          <TabsTrigger value="company" className="gap-1.5" data-testid="tab-company">
            <Building2 className="w-4 h-4" />
            {t("profile.companyData")}
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5" data-testid="tab-security">
            <Lock className="w-4 h-4" />
            {t("profile.security")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">{t("profile.personalInfo")}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">{t("profile.firstName")}</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder={t("profile.firstNamePlaceholder")}
                    data-testid="input-profile-firstname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t("profile.lastName")}</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder={t("profile.lastNamePlaceholder")}
                    data-testid="input-profile-lastname"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t("profile.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  data-testid="input-profile-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">{t("profile.phone")}</Label>
                <PhoneCountrySelector
                  selectedCountry={phoneCountry}
                  onCountryChange={setPhoneCountry}
                  phone={phone}
                  onPhoneChange={setPhone}
                  data-testid="input-profile-phone"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">{t("profile.aboutYou")}</Label>
                <Input
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t("profile.aboutPlaceholder")}
                  data-testid="input-profile-bio"
                />
              </div>

              <Button
                onClick={handleSavePersonal}
                disabled={isSavingPersonal}
                className="w-full sm:w-auto"
                data-testid="button-save-personal"
              >
                {isSavingPersonal ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("profile.saving")}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {t("profile.savePersonal")}
                  </>
                )}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="company">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-2">{t("profile.companyInfo")}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t("profile.companyInfoDesc")}
            </p>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t("profile.accountType")}</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={accountType === "person" ? "default" : "outline"}
                    onClick={() => setAccountType("person")}
                    className="flex-1 toggle-elevate"
                    data-testid="button-account-person"
                  >
                    <User className="w-4 h-4 mr-2" />
                    {t("profile.individual")}
                  </Button>
                  <Button
                    type="button"
                    variant={accountType === "company" ? "default" : "outline"}
                    onClick={() => setAccountType("company")}
                    className="flex-1 toggle-elevate"
                    data-testid="button-account-company"
                  >
                    <Building2 className="w-4 h-4 mr-2" />
                    {t("profile.company")}
                  </Button>
                </div>
              </div>

              {accountType === "company" && (
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">{t("profile.companyName")}</Label>
                    <Input
                      id="companyName"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder={t("profile.companyNamePlaceholder")}
                      data-testid="input-company-name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tradingName">{t("profile.tradingName")}</Label>
                    <Input
                      id="tradingName"
                      value={tradingName}
                      onChange={(e) => setTradingName(e.target.value)}
                      placeholder={t("profile.tradingNamePlaceholder")}
                      data-testid="input-trading-name"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cnpj">{t("profile.cnpj")}</Label>
                      <Input
                        id="cnpj"
                        value={cnpj}
                        onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                        placeholder="00.000.000/0000-00"
                        data-testid="input-cnpj"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="stateRegistration">{t("profile.stateRegistration")}</Label>
                      <Input
                        id="stateRegistration"
                        value={stateRegistration}
                        onChange={(e) => setStateRegistration(e.target.value)}
                        placeholder={t("profile.stateRegistrationPlaceholder")}
                        data-testid="input-state-registration"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="companyAddress">{t("profile.companyAddress")}</Label>
                    <Input
                      id="companyAddress"
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      placeholder={t("profile.companyAddressPlaceholder")}
                      data-testid="input-company-address"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="companyPhone">{t("profile.companyPhone")}</Label>
                      <PhoneCountrySelector
                        selectedCountry={companyPhoneCountry}
                        onCountryChange={setCompanyPhoneCountry}
                        phone={companyPhone}
                        onPhoneChange={setCompanyPhone}
                        data-testid="input-company-phone"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="companyEmail">{t("profile.companyEmail")}</Label>
                      <Input
                        id="companyEmail"
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        placeholder={t("profile.companyEmailPlaceholder")}
                        data-testid="input-company-email"
                      />
                    </div>
                  </div>
                </div>
              )}

              <Button
                onClick={handleSaveCompany}
                disabled={isSavingCompany}
                className="w-full sm:w-auto"
                data-testid="button-save-company"
              >
                {isSavingCompany ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("profile.saving")}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {t("profile.saveCompany")}
                  </>
                )}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-2">{hasPassword ? t("profile.changePassword") : t("profile.setPassword")}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {hasPassword ? t("profile.changePasswordDesc") : t("profile.setPasswordDesc")}
            </p>
            <div className="space-y-4 max-w-md">
              {hasPassword && (
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">{t("profile.currentPassword")}</Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder={t("profile.currentPasswordPlaceholder")}
                      className="pr-10"
                      data-testid="input-current-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      tabIndex={-1}
                      data-testid="button-toggle-current-password"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="newPassword">{t("profile.newPassword")}</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("profile.newPasswordPlaceholder")}
                    className="pr-10"
                    data-testid="input-new-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    tabIndex={-1}
                    data-testid="button-toggle-new-password"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {newPassword.length > 0 && (
                <div className="space-y-1.5">
                  {passwordChecks.map((check, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs" data-testid={`password-check-${i}`}>
                      {check.met ? (
                        <Check className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span className={check.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t("profile.confirmPassword")}</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("profile.confirmPasswordPlaceholder")}
                    className="pr-10"
                    data-testid="input-confirm-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                    data-testid="button-toggle-confirm-password"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
                {confirmPassword.length > 0 && !passwordsMatch && (
                  <p className="text-xs text-destructive" data-testid="text-passwords-no-match">
                    {t("profile.passwordsDoNotMatch")}
                  </p>
                )}
              </div>

              <Button
                onClick={handleChangePassword}
                disabled={changePasswordMutation.isPending || !allPasswordChecksMet || !passwordsMatch || (hasPassword && !currentPassword)}
                className="w-full sm:w-auto"
                data-testid="button-save-password"
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("profile.saving")}
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mr-2" />
                    {hasPassword ? t("profile.changePassword") : t("profile.setPassword")}
                  </>
                )}
              </Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
