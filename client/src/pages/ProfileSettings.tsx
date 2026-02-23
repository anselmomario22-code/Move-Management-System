import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import {
  Loader2, User, Building2, Camera, Save, ArrowLeft, ImageIcon, Lock, Eye, EyeOff, Check, X,
  Truck, FileText, Upload, CheckCircle, Clock, XCircle, Shield, Car, Pencil, Sparkles,
  MapPin, Calendar, Star, Package, Mail, Globe, Info,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useTranslation, tVehicleName, localeNames } from "@/lib/i18n";
import { useUpload } from "@/hooks/use-upload";
import { getRegionalConfig, applyPhoneMask } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber, parsePhoneNumber } from "@/components/PhoneCountrySelector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

interface DocumentUploadState {
  file: File | null;
  previewUrl: string | null;
  uploadedUrl: string | null;
  isUploading: boolean;
}

const initialDocState: DocumentUploadState = {
  file: null,
  previewUrl: null,
  uploadedUrl: null,
  isUploading: false,
};

function DocumentUploadCard({
  label,
  description,
  icon: Icon,
  currentUrl,
  state,
  onFileSelect,
  onRemove,
  onValidationError,
  testIdPrefix,
}: {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  currentUrl?: string | null;
  state: DocumentUploadState;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  onValidationError: (msg: string) => void;
  testIdPrefix: string;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onValidationError(t("driverDocs.invalidFileType"));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      onValidationError(t("driverDocs.fileTooLarge"));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    onFileSelect(file);
  };

  const displayUrl = state.previewUrl || currentUrl;
  const hasNewFile = !!state.file;

  return (
    <div className="border rounded-md p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium text-sm">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {currentUrl && !hasNewFile && (
            <Badge variant="outline" className="text-xs">
              <CheckCircle className="w-3 h-3 mr-1" />
              {t("driverDocs.uploaded")}
            </Badge>
          )}
          {hasNewFile && (
            <Badge variant="outline" className="text-xs">
              <ImageIcon className="w-3 h-3 mr-1" />
              {t("driverDocs.newFile")}
            </Badge>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{description}</p>

      {displayUrl && (
        <div className="relative group">
          <img
            src={displayUrl}
            alt={label}
            className="w-full max-h-48 object-contain rounded-md border bg-muted/30"
            data-testid={`img-preview-${testIdPrefix}`}
          />
          {hasNewFile && (
            <Button
              size="icon"
              variant="destructive"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={onRemove}
              data-testid={`button-remove-${testIdPrefix}`}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif"
          className="hidden"
          onChange={handleChange}
          data-testid={`input-file-${testIdPrefix}`}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={state.isUploading}
          data-testid={`button-upload-${testIdPrefix}`}
        >
          {state.isUploading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Upload className="w-4 h-4 mr-2" />
          )}
          {hasNewFile ? t("driverDocs.changeFile") : t("driverDocs.chooseFile")}
        </Button>
      </div>
    </div>
  );
}

export default function ProfileSettings() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: vehicleTypesList } = useVehicleTypes();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t, locale } = useTranslation();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const effectiveRole = profile?.activeRole || profile?.role || "customer";
  const isDriverMode = effectiveRole === "driver";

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
  const [customerCpf, setCustomerCpf] = useState("");
  const [customerDob, setCustomerDob] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerState, setCustomerState] = useState("");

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

  const [vehicleTypeId, setVehicleTypeId] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [driverCity, setDriverCity] = useState("");
  const [driverState, setDriverState] = useState("");
  const [driverAddress, setDriverAddress] = useState("");
  const [driverCpf, setDriverCpf] = useState("");
  const [driverDob, setDriverDob] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [docStates, setDocStates] = useState<Record<string, DocumentUploadState>>({
    driverLicense: { ...initialDocState },
    vehicleRegistration: { ...initialDocState },
    insurance: { ...initialDocState },
    profilePhoto: { ...initialDocState },
  });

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
      if (!isDriverMode) {
        setCustomerCpf(profile.cpf || "");
        setCustomerDob(profile.dateOfBirth || "");
        setCustomerAddress(profile.address || "");
        setCustomerCity(profile.city || "");
        setCustomerState(profile.state || "");
      }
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

      setVehicleTypeId(profile.vehicleTypeId ? String(profile.vehicleTypeId) : "");
      setLicensePlate(profile.licensePlate || "");
      setVehicleModel(profile.vehicleModel || "");
      setVehicleYear(profile.vehicleYear || "");
      setVehicleColor(profile.vehicleColor || "");
      setEmergencyContactName(profile.emergencyContactName || "");
      setEmergencyContactPhone(profile.emergencyContactPhone || "");
      setDriverCity(profile.city || "");
      setDriverState(profile.state || "");
      setDriverAddress(profile.address || "");
      setDriverCpf(profile.cpf || "");
      setDriverDob(profile.dateOfBirth || "");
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

  const updateDocsMutation = useMutation({
    mutationFn: async (data: Record<string, string>) => {
      return apiRequest(
        api.profiles.uploadDocuments.method,
        api.profiles.uploadDocuments.path,
        data
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
    },
  });

  const handleSavePersonal = async () => {
    try {
      await updateUserMutation.mutateAsync({ firstName, lastName, email });
      const profileData: Record<string, any> = { phone: getFullPhoneNumber(phone, phoneCountry), bio };
      if (isDriverMode) {
        profileData.emergencyContactName = emergencyContactName;
        profileData.emergencyContactPhone = emergencyContactPhone;
        profileData.cpf = driverCpf;
        profileData.dateOfBirth = driverDob;
        profileData.address = driverAddress;
        profileData.city = driverCity;
        profileData.state = driverState;
      } else {
        profileData.cpf = customerCpf;
        profileData.dateOfBirth = customerDob;
        profileData.address = customerAddress;
        profileData.city = customerCity;
        profileData.state = customerState;
      }
      await updateProfileMutation.mutateAsync(profileData);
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

  const handleSaveVehicle = async () => {
    try {
      const updates: Record<string, any> = {
        licensePlate,
        vehicleModel,
        vehicleYear,
        vehicleColor,
      };
      if (vehicleTypeId) {
        updates.vehicleTypeId = Number(vehicleTypeId);
      }
      await updateProfileMutation.mutateAsync(updates);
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

  const updateDocState = (key: string, update: Partial<DocumentUploadState>) => {
    setDocStates(prev => ({
      ...prev,
      [key]: { ...prev[key], ...update },
    }));
  };

  const handleDocFileSelect = (key: string, file: File) => {
    const previewUrl = URL.createObjectURL(file);
    updateDocState(key, { file, previewUrl });
  };

  const handleDocRemove = (key: string) => {
    const state = docStates[key];
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    updateDocState(key, { ...initialDocState });
  };

  const handleDocValidationError = useCallback((msg: string) => {
    toast({ title: t("driverDocs.invalidFile"), description: msg, variant: "destructive" });
  }, [toast, t]);

  const uploadFileToServer = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    if (!response.ok) throw new Error(t("driverDocs.uploadFailed"));
    const { url } = await response.json();
    return url;
  };

  const handleSaveDocuments = async () => {
    const updates: Record<string, string> = {};
    try {
      for (const [key, state] of Object.entries(docStates)) {
        if (state.file) {
          updateDocState(key, { isUploading: true });
          const url = state.uploadedUrl || await uploadFileToServer(state.file);
          updateDocState(key, { isUploading: false, uploadedUrl: url });
          const fieldKey = key === "driverLicense" ? "driverLicenseUrl"
            : key === "vehicleRegistration" ? "vehicleRegistrationUrl"
            : key === "insurance" ? "insuranceUrl"
            : "profilePhotoUrl";
          updates[fieldKey] = url;
        }
      }

      if (Object.keys(updates).length === 0) {
        toast({
          title: t("driverDocs.noChanges"),
          description: t("driverDocs.selectDocument"),
          variant: "destructive",
        });
        return;
      }

      updateDocsMutation.mutate(updates, {
        onSuccess: () => {
          toast({
            title: t("driverDocs.documentsSaved"),
            description: t("driverDocs.submittedForReview"),
          });
          setDocStates({
            driverLicense: { ...initialDocState },
            vehicleRegistration: { ...initialDocState },
            insurance: { ...initialDocState },
            profilePhoto: { ...initialDocState },
          });
        },
        onError: (error) => {
          toast({
            title: t("driverDocs.failedToSave"),
            description: error instanceof Error ? error.message : t("common.tryAgain"),
            variant: "destructive",
          });
        },
      });
    } catch {
      Object.keys(docStates).forEach(key => updateDocState(key, { isUploading: false }));
      toast({
        title: t("driverDocs.uploadFailed"),
        description: t("driverDocs.uploadFailedDesc"),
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

  const formatCustomerCpf = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  };

  const formatDateInput = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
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
  const isSavingVehicle = updateProfileMutation.isPending;
  const anyDocUploading = Object.values(docStates).some(s => s.isUploading);
  const hasAnyDocFile = Object.values(docStates).some(s => s.file !== null);

  const roleLabel = profile?.role === "admin" ? t("profile.roleAdmin") : isDriverMode ? t("profile.roleDriver") : t("profile.roleCustomer");

  const verificationStatusConfig: Record<string, { color: string; icon: typeof Clock }> = {
    pending: { color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: Clock },
    approved: { color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle },
    rejected: { color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: XCircle },
  };

  const driverStatus = (profile?.verificationStatus as string) || "pending";
  const statusConfig = verificationStatusConfig[driverStatus] || verificationStatusConfig.pending;
  const StatusIcon = statusConfig.icon;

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

      <div className="mb-6">
        <RoleSwitchBanner currentRole={effectiveRole as "customer" | "driver" | "admin"} stayOnPage />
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

      {isDriverMode ? (
        <Tabs defaultValue="personal" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="personal" className="gap-1.5" data-testid="tab-personal">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{t("profile.personalData")}</span>
            </TabsTrigger>
            <TabsTrigger value="vehicle" className="gap-1.5" data-testid="tab-vehicle">
              <Truck className="w-4 h-4" />
              <span className="hidden sm:inline">{t("adminDrivers.vehicle") || "Vehicle"}</span>
            </TabsTrigger>
            <TabsTrigger value="documents" className="gap-1.5" data-testid="tab-documents">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">{t("adminDrivers.documents") || "Docs"}</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-1.5" data-testid="tab-security">
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">{t("profile.security")}</span>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.emergencyContact") || "Emergency Contact"}</Label>
                    <Input
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder={t("adminDrivers.name") || "Name"}
                      data-testid="input-emergency-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("admin.phone") || "Phone"}</Label>
                    <Input
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      placeholder={t("admin.phone") || "Phone"}
                      data-testid="input-emergency-phone"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>CPF</Label>
                    <Input
                      value={driverCpf}
                      onChange={(e) => setDriverCpf(e.target.value)}
                      placeholder="000.000.000-00"
                      data-testid="input-driver-cpf"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.dateOfBirth") || "Date of Birth"}</Label>
                    <Input
                      value={driverDob}
                      onChange={(e) => setDriverDob(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      data-testid="input-driver-dob"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.address") || "Address"}</Label>
                    <Input
                      value={driverAddress}
                      onChange={(e) => setDriverAddress(e.target.value)}
                      data-testid="input-driver-address"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("profile.city")}</Label>
                    <Input
                      value={driverCity}
                      onChange={(e) => setDriverCity(e.target.value)}
                      data-testid="input-driver-city"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("profile.state")}</Label>
                    <Input
                      value={driverState}
                      onChange={(e) => setDriverState(e.target.value)}
                      data-testid="input-driver-state"
                    />
                  </div>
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

          <TabsContent value="vehicle">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-2">{t("adminDrivers.vehicle") || "Vehicle Information"}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("adminDrivers.driverDetailsDesc") || "Manage your vehicle details"}
              </p>

              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">{t("driverDocs.verificationStatus") || "Verification"}:</span>
                  <Badge className={statusConfig.color}>
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {driverStatus === "pending" ? t("driverDocs.pendingReview") : driverStatus === "approved" ? t("driverDocs.verified") : t("driverDocs.rejected")}
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t("admin.vehicleType") || "Vehicle Type"}</Label>
                  <Select
                    value={vehicleTypeId}
                    onValueChange={setVehicleTypeId}
                  >
                    <SelectTrigger data-testid="select-vehicle-type">
                      <SelectValue placeholder={t("admin.selectVehicle") || "Select vehicle"} />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicleTypesList?.map((vt) => (
                        <SelectItem key={vt.id} value={String(vt.id)}>
                          {tVehicleName(vt.type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.licensePlate") || "License Plate"}</Label>
                    <Input
                      value={licensePlate}
                      onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                      placeholder="ABC-1234"
                      className="font-mono"
                      data-testid="input-license-plate"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.vehicleModel") || "Model"}</Label>
                    <Input
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      data-testid="input-vehicle-model"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.vehicleYear") || "Year"}</Label>
                    <Input
                      value={vehicleYear}
                      onChange={(e) => setVehicleYear(e.target.value)}
                      placeholder="2024"
                      data-testid="input-vehicle-year"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("adminDrivers.vehicleColor") || "Color"}</Label>
                    <Input
                      value={vehicleColor}
                      onChange={(e) => setVehicleColor(e.target.value)}
                      data-testid="input-vehicle-color"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleSaveVehicle}
                  disabled={isSavingVehicle}
                  className="w-full sm:w-auto"
                  data-testid="button-save-vehicle"
                >
                  {isSavingVehicle ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {t("profile.saving")}
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {t("common.save") || "Save"}
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="documents">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("driverDocs.uploadDocuments") || "Documents"}</CardTitle>
                  <CardDescription>
                    {t("driverDocs.uploadDesc") || "Upload your documents for verification"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <DocumentUploadCard
                    label={t("driverDocs.driverLicense") || "Driver License"}
                    description={t("driverDocs.driverLicenseDesc") || "Upload your driver license"}
                    icon={FileText}
                    currentUrl={profile?.driverLicenseUrl}
                    state={docStates.driverLicense}
                    onFileSelect={(f) => handleDocFileSelect("driverLicense", f)}
                    onRemove={() => handleDocRemove("driverLicense")}
                    onValidationError={handleDocValidationError}
                    testIdPrefix="driver-license"
                  />

                  <DocumentUploadCard
                    label={t("driverDocs.vehicleRegistration") || "Vehicle Registration"}
                    description={t("driverDocs.vehicleRegistrationDesc") || "Upload vehicle registration"}
                    icon={Car}
                    currentUrl={profile?.vehicleRegistrationUrl}
                    state={docStates.vehicleRegistration}
                    onFileSelect={(f) => handleDocFileSelect("vehicleRegistration", f)}
                    onRemove={() => handleDocRemove("vehicleRegistration")}
                    onValidationError={handleDocValidationError}
                    testIdPrefix="vehicle-registration"
                  />

                  <DocumentUploadCard
                    label={t("driverDocs.insurance") || "Insurance"}
                    description={t("driverDocs.insuranceDesc") || "Upload insurance document"}
                    icon={Shield}
                    currentUrl={profile?.insuranceUrl}
                    state={docStates.insurance}
                    onFileSelect={(f) => handleDocFileSelect("insurance", f)}
                    onRemove={() => handleDocRemove("insurance")}
                    onValidationError={handleDocValidationError}
                    testIdPrefix="insurance"
                  />

                  <DocumentUploadCard
                    label={t("driverDocs.profilePhoto") || "Profile Photo"}
                    description={t("driverDocs.profilePhotoDesc") || "Upload profile photo"}
                    icon={Camera}
                    currentUrl={profile?.profilePhotoUrl}
                    state={docStates.profilePhoto}
                    onFileSelect={(f) => handleDocFileSelect("profilePhoto", f)}
                    onRemove={() => handleDocRemove("profilePhoto")}
                    onValidationError={handleDocValidationError}
                    testIdPrefix="profile-photo"
                  />
                </CardContent>
              </Card>

              <Button
                onClick={handleSaveDocuments}
                disabled={updateDocsMutation.isPending || anyDocUploading || !hasAnyDocFile}
                className="w-full"
                data-testid="button-save-documents"
              >
                {(updateDocsMutation.isPending || anyDocUploading) ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                {anyDocUploading ? t("driverDocs.uploading") : updateDocsMutation.isPending ? t("driverDocs.savingDocuments") : t("driverDocs.saveSubmit") || "Save Documents"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="security">
            {renderSecurityTab()}
          </TabsContent>
        </Tabs>
      ) : (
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
            <div className="space-y-6">
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Info className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold">{t("profile.accountOverview")}</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="text-center p-3 rounded-lg bg-muted/50" data-testid="stat-member-since">
                    <Calendar className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-xs text-muted-foreground">{t("profile.memberSince")}</p>
                    <p className="text-sm font-semibold">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : "—"}
                    </p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50" data-testid="stat-total-shipments">
                    <Package className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-xs text-muted-foreground">{t("profile.totalShipments")}</p>
                    <p className="text-sm font-semibold">{profile?.totalMoves || 0}</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50" data-testid="stat-rating">
                    <Star className="w-5 h-5 mx-auto mb-1 text-amber-500" />
                    <p className="text-xs text-muted-foreground">{t("profile.customerRating")}</p>
                    <p className="text-sm font-semibold">{profile?.rating ? Number(profile.rating).toFixed(1) : "5.0"}</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/50" data-testid="stat-email-status">
                    <Mail className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-xs text-muted-foreground">{t("profile.emailStatus")}</p>
                    <p className="text-sm font-semibold">
                      {(user as any).emailVerified ? (
                        <span className="text-green-600 dark:text-green-400 flex items-center justify-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {t("profile.emailVerified")}
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {t("profile.emailNotVerified")}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </Card>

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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customerCpf">{t("profile.cpf")}</Label>
                      <Input
                        id="customerCpf"
                        value={customerCpf}
                        onChange={(e) => setCustomerCpf(formatCustomerCpf(e.target.value))}
                        placeholder={t("profile.cpfPlaceholder")}
                        data-testid="input-profile-cpf"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customerDob">{t("profile.dateOfBirth")}</Label>
                      <Input
                        id="customerDob"
                        value={customerDob}
                        onChange={(e) => setCustomerDob(formatDateInput(e.target.value))}
                        placeholder={t("profile.dateOfBirthPlaceholder")}
                        data-testid="input-profile-dob"
                      />
                    </div>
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
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold">{t("profile.addressInfo")}</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">{t("profile.addressInfoDesc")}</p>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerAddress">{t("profile.address")}</Label>
                    <Input
                      id="customerAddress"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder={t("profile.addressPlaceholder")}
                      data-testid="input-profile-address"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customerCity">{t("profile.city")}</Label>
                      <Input
                        id="customerCity"
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        placeholder={t("profile.cityPlaceholder")}
                        data-testid="input-profile-city"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customerState">{t("profile.state")}</Label>
                      <Input
                        id="customerState"
                        value={customerState}
                        onChange={(e) => setCustomerState(e.target.value)}
                        placeholder={t("profile.statePlaceholder")}
                        data-testid="input-profile-state"
                      />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Globe className="w-5 h-5 text-primary" />
                  <h3 className="text-lg font-semibold">{t("profile.preferredLanguage")}</h3>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border" data-testid="display-preferred-language">
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t("profile.preferredLanguage")}</p>
                      <p className="text-xs text-muted-foreground">{t("profile.preferredLanguageDesc")}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {localeNames[profile?.preferredLanguage as keyof typeof localeNames] || localeNames[locale] || "English"}
                  </Badge>
                </div>
              </Card>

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
            {renderSecurityTab()}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );

  function renderSecurityTab() {
    return (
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
    );
  }
}
