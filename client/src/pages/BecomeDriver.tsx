import { useState, useRef, useMemo } from "react";
import { useProfile } from "@/hooks/use-profiles";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DateInput } from "@/components/DateInput";
import { useToast } from "@/hooks/use-toast";
import {
  User,
  Truck,
  FileText,
  CheckCircle,
  Clock,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Upload,
  Camera,
  Shield,
  ClipboardCheck,
  Loader2,
  X,
  Image as ImageIcon,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { tVehicleName, tVehicleDesc, useTranslation } from "@/lib/i18n";
import { getUserCountryCode } from "@/lib/currency";
import { getRegionalConfig, applyPhoneMask, applyDocumentMask } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";

const STEPS = [
  { id: 1, icon: User, key: "personal" },
  { id: 2, icon: Truck, key: "vehicle" },
  { id: 3, icon: FileText, key: "documents" },
  { id: 4, icon: ClipboardCheck, key: "review" },
];

async function uploadFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.url;
}

export default function BecomeDriver() {
  const { t } = useTranslation();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: vehicleTypes } = useVehicleTypes();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);

  const countryCode = getUserCountryCode();
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);
  const [phoneCountry, setPhoneCountry] = useState(countryCode || "BR");
  const [whatsappCountry, setWhatsappCountry] = useState(countryCode || "BR");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(false);
  const [emergencyPhoneCountry, setEmergencyPhoneCountry] = useState(countryCode || "BR");

  const profilePhotoRef = useRef<HTMLInputElement>(null);
  const driverLicenseRef = useRef<HTMLInputElement>(null);
  const vehicleRegRef = useRef<HTMLInputElement>(null);
  const insuranceRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState<Record<string, boolean>>({});

  const [formData, setFormData] = useState({
    phone: "",
    whatsapp: "",
    cpf: "",
    dateOfBirth: "",
    city: "",
    state: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    bio: "",
    vehicleTypeId: "",
    licensePlate: "",
    vehicleModel: "",
    vehicleYear: "",
    vehicleColor: "",
    profilePhotoUrl: "",
    driverLicenseUrl: "",
    driverLicenseNumber: "",
    driverLicenseExpiry: "",
    vehicleRegistrationUrl: "",
    insuranceUrl: "",
  });

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (field: string, file: File) => {
    setUploading((prev) => ({ ...prev, [field]: true }));
    try {
      const url = await uploadFile(file);
      updateField(field, url);
      toast({ title: t("driverReg.uploadSuccess") });
    } catch {
      toast({
        title: t("driverReg.uploadFailed"),
        variant: "destructive",
      });
    } finally {
      setUploading((prev) => ({ ...prev, [field]: false }));
    }
  };

  const applyAsDriver = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiRequest(api.profiles.applyAsDriver.method, api.profiles.applyAsDriver.path, {
        ...data,
        vehicleTypeId: parseInt(data.vehicleTypeId),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: t("becomeDriver.submitted"),
        description: t("becomeDriver.submittedDesc"),
      });
      setLocation("/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: t("becomeDriver.failed"),
        description: error.message || t("common.tryAgain"),
        variant: "destructive",
      });
    },
  });

  if (profileLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  if (profile?.role === "driver") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2" data-testid="text-already-driver">
              {t("becomeDriver.alreadyDriver")}
            </h2>
            <p className="text-muted-foreground mb-4">{t("becomeDriver.alreadyDriverDesc")}</p>
            <Link href="/driver">
              <Button data-testid="button-go-driver">{t("becomeDriver.goToDriverDashboard")}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profile?.driverApplicationDate && profile?.verificationStatus === "pending") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <Clock className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2" data-testid="text-under-review">
              {t("becomeDriver.underReview")}
            </h2>
            <p className="text-muted-foreground mb-4">{t("becomeDriver.underReviewDesc")}</p>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-go-dashboard">
                {t("becomeDriver.backToDashboard")}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profile?.canBeDriver && profile?.verificationStatus === "approved") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2" data-testid="text-approved">
              {t("becomeDriver.approved")}
            </h2>
            <p className="text-muted-foreground mb-4">{t("becomeDriver.approvedDesc")}</p>
            <Link href="/dashboard">
              <Button data-testid="button-go-dashboard">{t("becomeDriver.backToDashboard")}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profile?.driverApplicationDate && profile?.verificationStatus === "rejected") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2" data-testid="text-rejected">
              {t("becomeDriver.notApproved")}
            </h2>
            <p className="text-muted-foreground mb-4">
              {profile?.verificationNotes || t("becomeDriver.notApprovedDesc")}
            </p>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-go-dashboard">
                {t("becomeDriver.backToDashboard")}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canGoNext = () => {
    if (currentStep === 1) {
      return !!(formData.phone && formData.cpf && formData.city && formData.state && formData.address);
    }
    if (currentStep === 2) {
      return !!(formData.vehicleTypeId && formData.licensePlate && formData.vehicleModel);
    }
    if (currentStep === 3) {
      return !!(formData.profilePhotoUrl && formData.driverLicenseUrl && formData.driverLicenseNumber);
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep < 4 && canGoNext()) {
      setCurrentStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((s) => s - 1);
    }
  };

  const handleSubmit = () => {
    if (!formData.vehicleTypeId || !formData.licensePlate) {
      toast({
        title: t("becomeDriver.missingInfo"),
        description: t("becomeDriver.missingInfoDesc"),
        variant: "destructive",
      });
      return;
    }
    applyAsDriver.mutate({
      ...formData,
      phone: getFullPhoneNumber(formData.phone || "", phoneCountry),
      whatsapp: whatsappSameAsPhone ? getFullPhoneNumber(formData.phone || "", phoneCountry) : (formData.whatsapp ? getFullPhoneNumber(formData.whatsapp, whatsappCountry) : undefined),
      emergencyContactPhone: getFullPhoneNumber(formData.emergencyContactPhone || "", emergencyPhoneCountry),
    });
  };

  const selectedVehicleType = vehicleTypes?.find((vt) => vt.id.toString() === formData.vehicleTypeId);

  const renderFileUpload = (
    field: string,
    label: string,
    ref: React.RefObject<HTMLInputElement | null>,
    accept: string = "image/*,.pdf"
  ) => {
    const url = formData[field as keyof typeof formData];
    const isUploading = uploading[field];
    const isImage = url && (url.includes(".jpg") || url.includes(".jpeg") || url.includes(".png") || url.includes(".webp") || url.includes("image"));

    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <input
          type="file"
          ref={ref}
          accept={accept}
          className="hidden"
          data-testid={`input-file-${field}`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(field, file);
          }}
        />
        {url ? (
          <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/30">
            {isImage ? (
              <Avatar className="h-12 w-12 rounded-md">
                <AvatarImage src={url} className="object-cover" />
                <AvatarFallback className="rounded-md">
                  <ImageIcon className="w-5 h-5 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
            ) : (
              <div className="h-12 w-12 rounded-md bg-muted flex items-center justify-center">
                <FileText className="w-5 h-5 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{t("driverReg.fileUploaded")}</p>
              <p className="text-xs text-muted-foreground truncate">{url}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              data-testid={`button-remove-${field}`}
              onClick={() => updateField(field, "")}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={isUploading}
            data-testid={`button-upload-${field}`}
            onClick={() => ref.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {isUploading ? t("driverReg.uploading") : t("driverReg.clickToUpload")}
          </Button>
        )}
      </div>
    );
  };

  const renderStep1 = () => (
    <div className="space-y-5">
      <div>
        <Label className="text-base font-medium mb-1 block">{t("driverReg.fullName")}</Label>
        <p className="text-sm text-muted-foreground" data-testid="text-user-name">
          {profile?.userId ? `${(profile as any).user?.firstName || ""} ${(profile as any).user?.lastName || ""}`.trim() || t("driverReg.nameFromAccount") : t("driverReg.nameFromAccount")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("driverReg.phone")} *</Label>
          <PhoneCountrySelector
            selectedCountry={phoneCountry}
            onCountryChange={setPhoneCountry}
            phone={formData.phone}
            onPhoneChange={(val) => updateField("phone", val)}
            data-testid="input-phone"
          />
        </div>
        <div className="space-y-2">
          <Label>{regional.documentLabel} *</Label>
          <Input
            placeholder={regional.documentPlaceholder}
            value={formData.cpf}
            onChange={(e) => updateField("cpf", applyDocumentMask(e.target.value, regional))}
            data-testid="input-cpf"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>WhatsApp</Label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappSameAsPhone}
              onChange={(e) => {
                setWhatsappSameAsPhone(e.target.checked);
                if (e.target.checked) {
                  updateField("whatsapp", formData.phone);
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
            phone={formData.whatsapp}
            onPhoneChange={(val) => updateField("whatsapp", val)}
            data-testid="input-whatsapp"
          />
        )}
        {whatsappSameAsPhone && (
          <p className="text-xs text-muted-foreground italic">{formData.phone ? getFullPhoneNumber(formData.phone, phoneCountry) : "—"}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>{t("driverReg.dateOfBirth")}</Label>
        <DateInput
          value={formData.dateOfBirth}
          onChange={(val) => updateField("dateOfBirth", val)}
          data-testid="input-date-of-birth"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("driverReg.city")} *</Label>
          <Input
            placeholder={t("driverReg.cityPlaceholder")}
            value={formData.city}
            onChange={(e) => updateField("city", e.target.value)}
            data-testid="input-city"
          />
        </div>
        <div className="space-y-2">
          <Label>{regional.stateLabel} *</Label>
          <Input
            placeholder={regional.statePlaceholder}
            value={formData.state}
            onChange={(e) => updateField("state", e.target.value)}
            data-testid="input-state"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>{regional.addressLabel} *</Label>
        <Input
          placeholder={regional.addressPlaceholder}
          value={formData.address}
          onChange={(e) => updateField("address", e.target.value)}
          data-testid="input-address"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("driverReg.emergencyContactName")}</Label>
          <Input
            placeholder={t("driverReg.emergencyContactNamePlaceholder")}
            value={formData.emergencyContactName}
            onChange={(e) => updateField("emergencyContactName", e.target.value)}
            data-testid="input-emergency-name"
          />
        </div>
        <div className="space-y-2">
          <Label>{t("driverReg.emergencyContactPhone")}</Label>
          <PhoneCountrySelector
            selectedCountry={emergencyPhoneCountry}
            onCountryChange={setEmergencyPhoneCountry}
            phone={formData.emergencyContactPhone}
            onPhoneChange={(val) => updateField("emergencyContactPhone", val)}
            data-testid="input-emergency-phone"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("driverReg.bio")}</Label>
        <Textarea
          placeholder={t("driverReg.bioPlaceholder")}
          value={formData.bio}
          onChange={(e) => updateField("bio", e.target.value)}
          rows={3}
          data-testid="input-bio"
        />
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>{t("driverReg.vehicleType")} *</Label>
        <Select
          value={formData.vehicleTypeId}
          onValueChange={(v) => updateField("vehicleTypeId", v)}
        >
          <SelectTrigger data-testid="select-vehicle-type">
            <SelectValue placeholder={t("driverReg.selectVehicle")} />
          </SelectTrigger>
          <SelectContent>
            {vehicleTypes?.map((vt) => (
              <SelectItem key={vt.id} value={vt.id.toString()} data-testid={`option-vehicle-${vt.id}`}>
                {tVehicleName(vt.type)} - {tVehicleDesc(vt.type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t("driverReg.licensePlate")} *</Label>
        <Input
          placeholder="ABC-1234"
          value={formData.licensePlate}
          onChange={(e) => updateField("licensePlate", e.target.value.toUpperCase())}
          data-testid="input-license-plate"
        />
      </div>

      <div className="space-y-2">
        <Label>{t("driverReg.vehicleModel")} *</Label>
        <Input
          placeholder={t("driverReg.vehicleModelPlaceholder")}
          value={formData.vehicleModel}
          onChange={(e) => updateField("vehicleModel", e.target.value)}
          data-testid="input-vehicle-model"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("driverReg.vehicleYear")}</Label>
          <Input
            placeholder="2024"
            value={formData.vehicleYear}
            onChange={(e) => updateField("vehicleYear", e.target.value)}
            data-testid="input-vehicle-year"
          />
        </div>
        <div className="space-y-2">
          <Label>{t("driverReg.vehicleColor")}</Label>
          <Input
            placeholder={t("driverReg.vehicleColorPlaceholder")}
            value={formData.vehicleColor}
            onChange={(e) => updateField("vehicleColor", e.target.value)}
            data-testid="input-vehicle-color"
          />
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Camera className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{t("driverReg.profilePhoto")}</span>
          <Badge variant="secondary" className="text-xs">{t("driverReg.required")}</Badge>
        </div>
        {renderFileUpload("profilePhotoUrl", t("driverReg.profilePhotoLabel"), profilePhotoRef, "image/*")}
      </div>

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{regional.driverLicenseLabel}</span>
          <Badge variant="secondary" className="text-xs">{t("driverReg.required")}</Badge>
        </div>
        {renderFileUpload("driverLicenseUrl", t("driverReg.driverLicenseFile"), driverLicenseRef)}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <Label>{t("driverReg.driverLicenseNumber")} *</Label>
            <Input
              placeholder={regional.driverLicensePlaceholder}
              value={formData.driverLicenseNumber}
              onChange={(e) => updateField("driverLicenseNumber", e.target.value)}
              data-testid="input-license-number"
            />
          </div>
          <div className="space-y-2">
            <Label>{t("driverReg.driverLicenseExpiry")}</Label>
            <DateInput
              value={formData.driverLicenseExpiry}
              onChange={(val) => updateField("driverLicenseExpiry", val)}
              data-testid="input-license-expiry"
            />
          </div>
        </div>
      </div>

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{regional.vehicleRegistrationLabel}</span>
        </div>
        {renderFileUpload("vehicleRegistrationUrl", t("driverReg.vehicleRegistrationFile"), vehicleRegRef)}
      </div>

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{t("driverReg.insurance")}</span>
          <Badge variant="outline" className="text-xs">{t("driverReg.optional")}</Badge>
        </div>
        {renderFileUpload("insuranceUrl", t("driverReg.insuranceFile"), insuranceRef)}
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">
          {t("driverReg.personalInfo")}
        </h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">{t("driverReg.phone")}</div>
          <div data-testid="review-phone">{formData.phone || "—"}</div>
          <div className="text-muted-foreground">{regional.documentLabel}</div>
          <div data-testid="review-cpf">{formData.cpf || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.dateOfBirth")}</div>
          <div data-testid="review-dob">{formData.dateOfBirth || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.city")}</div>
          <div data-testid="review-city">{formData.city || "—"}</div>
          <div className="text-muted-foreground">{regional.stateLabel}</div>
          <div data-testid="review-state">{formData.state || "—"}</div>
          <div className="text-muted-foreground">{regional.addressLabel}</div>
          <div data-testid="review-address">{formData.address || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.emergencyContactName")}</div>
          <div data-testid="review-emergency-name">{formData.emergencyContactName || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.emergencyContactPhone")}</div>
          <div data-testid="review-emergency-phone">{formData.emergencyContactPhone || "—"}</div>
          {formData.bio && (
            <>
              <div className="text-muted-foreground">{t("driverReg.bio")}</div>
              <div data-testid="review-bio">{formData.bio}</div>
            </>
          )}
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">
          {t("driverReg.vehicleInfo")}
        </h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">{t("driverReg.vehicleType")}</div>
          <div data-testid="review-vehicle-type">
            {selectedVehicleType ? tVehicleName(selectedVehicleType.type) : "—"}
          </div>
          <div className="text-muted-foreground">{t("driverReg.licensePlate")}</div>
          <div data-testid="review-license-plate">{formData.licensePlate || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.vehicleModel")}</div>
          <div data-testid="review-vehicle-model">{formData.vehicleModel || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.vehicleYear")}</div>
          <div data-testid="review-vehicle-year">{formData.vehicleYear || "—"}</div>
          <div className="text-muted-foreground">{t("driverReg.vehicleColor")}</div>
          <div data-testid="review-vehicle-color">{formData.vehicleColor || "—"}</div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">
          {t("driverReg.documents")}
        </h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {formData.profilePhotoUrl ? (
              <Avatar className="h-10 w-10">
                <AvatarImage src={formData.profilePhotoUrl} />
                <AvatarFallback><Camera className="w-4 h-4" /></AvatarFallback>
              </Avatar>
            ) : (
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                <Camera className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
            <div>
              <p className="text-sm font-medium">{t("driverReg.profilePhoto")}</p>
              <p className="text-xs text-muted-foreground">
                {formData.profilePhotoUrl ? (
                  <Badge variant="secondary" className="text-xs">{t("driverReg.uploaded")}</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs">{t("driverReg.notUploaded")}</Badge>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
              <Shield className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">{regional.driverLicenseLabel}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {formData.driverLicenseUrl ? (
                  <Badge variant="secondary" className="text-xs">{t("driverReg.uploaded")}</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs">{t("driverReg.notUploaded")}</Badge>
                )}
                {formData.driverLicenseNumber && (
                  <span className="text-xs text-muted-foreground">#{formData.driverLicenseNumber}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
              <FileText className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">{regional.vehicleRegistrationLabel}</p>
              <p className="text-xs">
                {formData.vehicleRegistrationUrl ? (
                  <Badge variant="secondary" className="text-xs">{t("driverReg.uploaded")}</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs">{t("driverReg.notUploaded")}</Badge>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
              <Shield className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">{t("driverReg.insurance")}</p>
              <p className="text-xs">
                {formData.insuranceUrl ? (
                  <Badge variant="secondary" className="text-xs">{t("driverReg.uploaded")}</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs">{t("driverReg.optional")}</Badge>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const stepTitles: Record<number, string> = {
    1: t("driverReg.stepPersonalTitle"),
    2: t("driverReg.stepVehicleTitle"),
    3: t("driverReg.stepDocumentsTitle"),
    4: t("driverReg.stepReviewTitle"),
  };

  const stepDescriptions: Record<number, string> = {
    1: t("driverReg.stepPersonalDesc"),
    2: t("driverReg.stepVehicleDesc"),
    3: t("driverReg.stepDocumentsDesc"),
    4: t("driverReg.stepReviewDesc"),
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">{t("driverReg.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("driverReg.subtitle")}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2" data-testid="stepper">
        {STEPS.map((step, index) => {
          const StepIcon = step.icon;
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <div key={step.id} className="flex items-center flex-1 last:flex-none">
              <button
                type="button"
                onClick={() => {
                  if (isCompleted) setCurrentStep(step.id);
                }}
                disabled={!isCompleted && !isActive}
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors shrink-0 ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : isCompleted
                      ? "border-primary bg-primary/10 text-primary cursor-pointer"
                      : "border-muted-foreground/30 text-muted-foreground/50"
                }`}
                data-testid={`step-${step.id}`}
              >
                {isCompleted ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <StepIcon className="w-5 h-5" />
                )}
              </button>
              {index < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 rounded ${
                    currentStep > step.id ? "bg-primary" : "bg-muted-foreground/20"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {(() => {
              const StepIcon = STEPS[currentStep - 1].icon;
              return <StepIcon className="w-5 h-5 text-primary" />;
            })()}
            {stepTitles[currentStep]}
          </CardTitle>
          <CardDescription>{stepDescriptions[currentStep]}</CardDescription>
        </CardHeader>
        <CardContent>
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}

          <div className="flex items-center justify-between gap-4 mt-8 pt-6 border-t">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
              data-testid="button-prev-step"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("common.back")}
            </Button>

            {currentStep < 4 ? (
              <Button
                onClick={handleNext}
                disabled={!canGoNext()}
                data-testid="button-next-step"
              >
                {t("common.next")}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={applyAsDriver.isPending}
                data-testid="button-submit-application"
              >
                {applyAsDriver.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                {applyAsDriver.isPending ? t("driverReg.submitting") : t("driverReg.submitApplication")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
