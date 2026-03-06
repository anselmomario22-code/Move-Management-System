import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/lib/i18n";
import { tVehicleName } from "@/lib/i18n";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { getUserCountryCode } from "@/lib/currency";
import { getRegionalConfig, applyDocumentMask, validatePhone, validateLicensePlate } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  User,
  MapPin,
  Truck,
  FileText,
  ClipboardCheck,
  ArrowLeft,
  ArrowRight,
  Upload,
  Loader2,
  X,
  Clock,
  Camera,
  Video,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";

import vehicleSedan from "@assets/images/vehicle-sedan.png";
import vehicleMinivan from "@assets/images/vehicle-minivan.png";
import vehiclePanelvan from "@assets/images/vehicle-panelvan.png";
import vehicleLightTruck from "@assets/images/vehicle-light-truck.png";
import vehicleMediumTruck from "@assets/images/vehicle-medium-truck.png";
import vehicleHeavyTruck from "@assets/images/vehicle-heavy-truck.png";
import vehicleMotorcycle from "@assets/images/vehicle-motorcycle.png";
import vehicleRefrigerated from "@assets/images/vehicle-refrigerated.png";
import vehicleFreezer from "@assets/images/vehicle-freezer.png";

const VEHICLE_IMAGES: Record<string, string> = {
  sedan: vehicleSedan,
  car: vehicleSedan,
  minivan: vehicleMinivan,
  panelvan: vehiclePanelvan,
  panel_van: vehiclePanelvan,
  light_truck: vehicleLightTruck,
  medium_truck: vehicleMediumTruck,
  heavy_truck: vehicleHeavyTruck,
  motorcycle: vehicleMotorcycle,
  refrigerated_van: vehicleRefrigerated,
  refrigerated: vehicleRefrigerated,
  freezer: vehicleFreezer,
};

const STEP_LABELS = [
  "Informações Pessoais",
  "Endereço Completo",
  "Informações do Veículo",
  "Documentos",
  "Revisão e Envio",
];

const STEP_ICONS = [User, MapPin, Truck, FileText, ClipboardCheck];

async function uploadFilePublic(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/upload-public", { method: "POST", body: formData });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.url;
}

export default function DriverOnboarding() {
  const { user, isLoading: authLoading } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { data: vehicleTypes } = useVehicleTypes();

  const { data: onboardingStatus } = useQuery<{
    hasDriverProfile: boolean;
    onboardingCompleted: boolean;
    verificationStatus: string | null;
  }>({
    queryKey: ['/api/driver/onboarding-status'],
    enabled: !!user,
  });

  useEffect(() => {
    if (onboardingStatus?.hasDriverProfile && onboardingStatus?.onboardingCompleted && onboardingStatus?.verificationStatus === 'approved') {
      setLocation('/driver-dashboard');
    }
  }, [onboardingStatus, setLocation]);

  const countryCode = getUserCountryCode();
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);

  const [currentStep, setCurrentStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [phoneCountry, setPhoneCountry] = useState(countryCode || "BR");
  const [whatsappCountry, setWhatsappCountry] = useState(countryCode || "BR");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(false);
  const [emergencyPhoneCountry, setEmergencyPhoneCountry] = useState(countryCode || "BR");

  const [formData, setFormData] = useState({
    phone: "",
    whatsapp: "",
    document: "",
    dateOfBirth: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    streetAddress: "",
    addressNumber: "",
    neighborhood: "",
    city: "",
    state: "",
    zipCode: "",
    vehicleTypeId: "",
    licensePlate: "",
    vehicleModel: "",
    vehicleYear: "",
    vehicleColor: "",
    profilePhotoUrl: "",
    driverLicenseUrl: "",
    vehicleRegistrationUrl: "",
    verificationVideoUrl: "",
  });

  const [uploading, setUploading] = useState<Record<string, boolean>>({});

  const profilePhotoRef = useRef<HTMLInputElement>(null);
  const driverLicenseRef = useRef<HTMLInputElement>(null);
  const vehicleRegRef = useRef<HTMLInputElement>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showCamera, setShowCamera] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const updateField = useCallback((field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const handleFileUpload = async (field: string, file: File) => {
    setUploading((prev) => ({ ...prev, [field]: true }));
    try {
      const url = await uploadFilePublic(file);
      updateField(field, url);
    } catch {
      toast({ title: "Falha no upload", description: "Tente novamente.", variant: "destructive" });
    } finally {
      setUploading((prev) => ({ ...prev, [field]: false }));
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 0) {
      if (!formData.phone) newErrors.phone = "Telefone é obrigatório";
      else {
        const phoneVal = validatePhone(formData.phone, getRegionalConfig(phoneCountry));
        if (!phoneVal.valid && formData.phone.replace(/\D/g, "").length > 0) {
          newErrors.phone = phoneVal.message || t("onboarding.validPhone");
        }
      }
      if (!formData.document) newErrors.document = `${regional.documentLabel} é obrigatório`;
      if (!formData.dateOfBirth) newErrors.dateOfBirth = "Data de nascimento é obrigatória";
      else if (!/^\d{2}-\d{2}-\d{4}$/.test(formData.dateOfBirth)) {
        newErrors.dateOfBirth = "Formato: DD-MM-AAAA";
      }
    }

    if (step === 1) {
      if (!formData.streetAddress) newErrors.streetAddress = "Endereço é obrigatório";
      if (!formData.addressNumber) newErrors.addressNumber = "Número é obrigatório";
      if (!formData.neighborhood) newErrors.neighborhood = "Bairro é obrigatório";
      if (!formData.city) newErrors.city = "Cidade é obrigatória";
      if (!formData.state) newErrors.state = `${regional.stateLabel} é obrigatório`;
      if (!formData.zipCode) newErrors.zipCode = `${regional.postalCodeLabel} é obrigatório`;
    }

    if (step === 2) {
      if (!formData.vehicleTypeId) newErrors.vehicleTypeId = "Selecione um tipo de veículo";
      if (!formData.licensePlate) newErrors.licensePlate = "Placa é obrigatória";
      else {
        const plateVal = validateLicensePlate(formData.licensePlate, regional);
        if (!plateVal.valid) newErrors.licensePlate = plateVal.message || "Placa inválida";
      }
      if (!formData.vehicleModel) newErrors.vehicleModel = "Modelo é obrigatório";
      if (!formData.vehicleYear) newErrors.vehicleYear = "Ano é obrigatório";
      else if (!/^\d{4}$/.test(formData.vehicleYear)) newErrors.vehicleYear = "Ano deve ter 4 dígitos";
      if (!formData.vehicleColor) newErrors.vehicleColor = "Cor é obrigatória";
    }

    if (step === 3) {
      if (!formData.profilePhotoUrl) newErrors.profilePhotoUrl = "Foto de perfil é obrigatória";
      if (!formData.driverLicenseUrl) newErrors.driverLicenseUrl = "CNH é obrigatória";
      if (!formData.vehicleRegistrationUrl) newErrors.vehicleRegistrationUrl = "CRLV é obrigatório";
      if (!formData.verificationVideoUrl) newErrors.verificationVideoUrl = "Vídeo de verificação é obrigatório";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((s) => Math.min(s + 1, 4));
    }
  };

  const handleBack = () => {
    setCurrentStep((s) => Math.max(s - 1, 0));
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 12, max: 15 } },
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setShowCamera(true);
    } catch {
      toast({ title: "Erro ao acessar câmera", description: "Permita o acesso à câmera e microfone.", variant: "destructive" });
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
      ? "video/webm;codecs=vp8,opus"
      : "video/webm";
    const recorder = new MediaRecorder(streamRef.current, {
      mimeType,
      videoBitsPerSecond: 150_000,
      audioBitsPerSecond: 32_000,
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setRecordedVideoUrl(url);
      stopCamera();

      setUploading((prev) => ({ ...prev, verificationVideoUrl: true }));
      try {
        const file = new File([blob], "verification-video.webm", { type: "video/webm" });
        const uploadedUrl = await uploadFilePublic(file);
        updateField("verificationVideoUrl", uploadedUrl);
      } catch {
        toast({ title: "Falha no upload do vídeo", variant: "destructive" });
      } finally {
        setUploading((prev) => ({ ...prev, verificationVideoUrl: false }));
      }
    };
    mediaRecorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
    setRecordingTime(10);

    timerRef.current = setInterval(() => {
      setRecordingTime((prev) => {
        if (prev <= 1) {
          stopRecording();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSubmit = async () => {
    if (!confirmChecked) return;
    setIsSubmitting(true);
    try {
      const payload = {
        phone: getFullPhoneNumber(formData.phone, phoneCountry),
        whatsapp: whatsappSameAsPhone ? getFullPhoneNumber(formData.phone, phoneCountry) : (formData.whatsapp ? getFullPhoneNumber(formData.whatsapp, whatsappCountry) : undefined),
        cpf: formData.document,
        dateOfBirth: formData.dateOfBirth,
        emergencyContactName: formData.emergencyContactName || undefined,
        emergencyContactPhone: formData.emergencyContactPhone
          ? getFullPhoneNumber(formData.emergencyContactPhone, emergencyPhoneCountry)
          : undefined,
        streetAddress: formData.streetAddress,
        addressNumber: formData.addressNumber,
        neighborhood: formData.neighborhood,
        city: formData.city,
        state: formData.state,
        zipCode: formData.zipCode,
        vehicleTypeId: parseInt(formData.vehicleTypeId),
        licensePlate: formData.licensePlate.toUpperCase(),
        vehicleModel: formData.vehicleModel,
        vehicleYear: formData.vehicleYear,
        vehicleColor: formData.vehicleColor,
        profilePhotoUrl: formData.profilePhotoUrl,
        driverLicenseUrl: formData.driverLicenseUrl,
        vehicleRegistrationUrl: formData.vehicleRegistrationUrl,
        verificationVideoUrl: formData.verificationVideoUrl,
        countryCode,
      };

      const res = await fetch("/api/driver/complete-onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Falha ao enviar");
      }

      setSubmitted(true);
    } catch (err: any) {
      toast({
        title: "Erro ao enviar",
        description: err.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2" data-testid="text-login-required">Faça login primeiro</h2>
          <p className="text-muted-foreground mb-4">Você precisa estar logado para completar seu cadastro.</p>
          <Link href="/login-driver">
            <Button data-testid="button-go-login">Ir para Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <img src={maavLogo} alt="MAAV Logistics" className="h-14 w-auto object-contain" data-testid="img-onboarding-logo" />
          </div>
          <Card className="p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center">
                <Clock className="w-10 h-10 text-amber-500" />
              </div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="text-pending-review">
                Cadastro Enviado!
              </h1>
              <p className="text-sm text-muted-foreground" data-testid="text-pending-review-desc">
                Seus documentos serão analisados pela equipe MAAV. A aprovação será entre 24 a 48 horas.
              </p>
              <Link href="/">
                <Button variant="outline" className="mt-4" data-testid="button-back-home">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar ao início
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const selectedVehicleType = vehicleTypes?.find((vt) => vt.id.toString() === formData.vehicleTypeId);

  const renderProgressBar = () => (
    <div className="w-full mb-6">
      <div className="flex items-center justify-between mb-2">
        {STEP_LABELS.map((label, i) => {
          const Icon = STEP_ICONS[i];
          const isActive = i === currentStep;
          const isCompleted = i < currentStep;
          return (
            <div key={i} className="flex flex-col items-center flex-1">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                  isCompleted
                    ? "bg-orange-500 text-white"
                    : isActive
                    ? "bg-orange-500 text-white"
                    : "bg-muted text-muted-foreground"
                }`}
                data-testid={`step-indicator-${i}`}
              >
                {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
              </div>
              <span className={`text-[10px] mt-1 text-center leading-tight hidden sm:block ${isActive || isCompleted ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="h-full bg-orange-500 rounded-full transition-all duration-300"
          style={{ width: `${((currentStep + 1) / 5) * 100}%` }}
          data-testid="progress-bar"
        />
      </div>
    </div>
  );

  const renderError = (field: string) =>
    errors[field] ? (
      <p className="text-xs text-destructive mt-1 flex items-center gap-1" data-testid={`error-${field}`}>
        <AlertCircle className="w-3 h-3 shrink-0" />
        {errors[field]}
      </p>
    ) : null;

  const renderFileUpload = (
    field: string,
    label: string,
    inputRef: React.RefObject<HTMLInputElement | null>,
    accept: string = "image/*,.pdf"
  ) => {
    const url = formData[field as keyof typeof formData];
    const isUploading = uploading[field];

    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <input
          type="file"
          ref={inputRef as React.RefObject<HTMLInputElement>}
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
            {accept.includes("image") ? (
              <img src={url} alt={label} className="w-14 h-14 rounded-md object-cover" />
            ) : (
              <div className="w-14 h-14 rounded-md bg-muted flex items-center justify-center">
                <FileText className="w-6 h-6 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-green-600">Arquivo enviado</p>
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
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {isUploading ? "Enviando..." : "Clique para enviar"}
          </Button>
        )}
        {renderError(field)}
      </div>
    );
  };

  const applyDateMask = (value: string): string => {
    const digits = value.replace(/\D/g, "");
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 8)}`;
  };

  const applyPostalCodeMask = (value: string): string => {
    if (regional.countryCode === "BR") {
      const digits = value.replace(/\D/g, "");
      if (digits.length <= 5) return digits;
      return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
    }
    return value;
  };

  const renderStep1 = () => (
    <div className="space-y-5">
      <div>
        <Label className="text-base font-medium mb-1 block">Nome Completo</Label>
        <p className="text-sm text-muted-foreground" data-testid="text-user-name">
          {user?.firstName || ""} {user?.lastName || ""}
        </p>
      </div>

      <div>
        <Label className="text-base font-medium mb-1 block">E-mail</Label>
        <p className="text-sm text-muted-foreground" data-testid="text-user-email">
          {user?.email || ""}
        </p>
      </div>

      <div className="space-y-2">
        <Label>Telefone *</Label>
        <PhoneCountrySelector
          selectedCountry={phoneCountry}
          onCountryChange={setPhoneCountry}
          phone={formData.phone}
          onPhoneChange={(val) => updateField("phone", val)}
          data-testid="input-phone"
          showValidation={!!errors.phone}
        />
        {renderError("phone")}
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
        <Label>{regional.documentLabel} *</Label>
        <Input
          placeholder={regional.documentPlaceholder}
          value={formData.document}
          onChange={(e) => updateField("document", applyDocumentMask(e.target.value, regional))}
          data-testid="input-document"
          className={errors.document ? "border-destructive" : ""}
        />
        {renderError("document")}
      </div>

      <div className="space-y-2">
        <Label>Data de Nascimento * <span className="text-xs text-muted-foreground">(DD-MM-AAAA)</span></Label>
        <Input
          placeholder="DD-MM-AAAA"
          value={formData.dateOfBirth}
          onChange={(e) => updateField("dateOfBirth", applyDateMask(e.target.value))}
          maxLength={10}
          data-testid="input-date-of-birth"
          className={errors.dateOfBirth ? "border-destructive" : ""}
        />
        {renderError("dateOfBirth")}
      </div>

      <div className="border-t pt-4">
        <p className="text-sm text-muted-foreground mb-3">Contato de Emergência (opcional)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input
              placeholder="Nome do contato"
              value={formData.emergencyContactName}
              onChange={(e) => updateField("emergencyContactName", e.target.value)}
              data-testid="input-emergency-name"
            />
          </div>
          <div className="space-y-2">
            <Label>Telefone</Label>
            <PhoneCountrySelector
              selectedCountry={emergencyPhoneCountry}
              onCountryChange={setEmergencyPhoneCountry}
              phone={formData.emergencyContactPhone}
              onPhoneChange={(val) => updateField("emergencyContactPhone", val)}
              data-testid="input-emergency-phone"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>{regional.addressLabel} *</Label>
        <Input
          placeholder={regional.addressPlaceholder}
          value={formData.streetAddress}
          onChange={(e) => updateField("streetAddress", e.target.value)}
          data-testid="input-street-address"
          className={errors.streetAddress ? "border-destructive" : ""}
        />
        {renderError("streetAddress")}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Número *</Label>
          <Input
            placeholder="123"
            value={formData.addressNumber}
            onChange={(e) => updateField("addressNumber", e.target.value)}
            data-testid="input-address-number"
            className={errors.addressNumber ? "border-destructive" : ""}
          />
          {renderError("addressNumber")}
        </div>
        <div className="space-y-2">
          <Label>Bairro *</Label>
          <Input
            placeholder="Bairro / Distrito"
            value={formData.neighborhood}
            onChange={(e) => updateField("neighborhood", e.target.value)}
            data-testid="input-neighborhood"
            className={errors.neighborhood ? "border-destructive" : ""}
          />
          {renderError("neighborhood")}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{regional.cityLabel} *</Label>
          <Input
            placeholder="Cidade"
            value={formData.city}
            onChange={(e) => updateField("city", e.target.value)}
            data-testid="input-city"
            className={errors.city ? "border-destructive" : ""}
          />
          {renderError("city")}
        </div>
        <div className="space-y-2">
          <Label>{regional.stateLabel} *</Label>
          <Input
            placeholder={regional.statePlaceholder}
            value={formData.state}
            onChange={(e) => updateField("state", e.target.value)}
            data-testid="input-state"
            className={errors.state ? "border-destructive" : ""}
          />
          {renderError("state")}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{regional.postalCodeLabel} *</Label>
        <Input
          placeholder={regional.postalCodePlaceholder}
          value={formData.zipCode}
          onChange={(e) => updateField("zipCode", applyPostalCodeMask(e.target.value))}
          data-testid="input-zip-code"
          className={errors.zipCode ? "border-destructive" : ""}
          maxLength={regional.countryCode === "BR" ? 9 : 10}
        />
        {renderError("zipCode")}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>Tipo de Veículo *</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" data-testid="vehicle-type-grid">
          {vehicleTypes?.map((vt) => {
            const isSelected = formData.vehicleTypeId === vt.id.toString();
            const imgSrc = VEHICLE_IMAGES[vt.type] || vehicleSedan;
            return (
              <button
                key={vt.id}
                type="button"
                onClick={() => updateField("vehicleTypeId", vt.id.toString())}
                className={`flex flex-col items-center gap-2 p-3 rounded-md border-2 transition-colors ${
                  isSelected ? "border-orange-500 bg-orange-50 dark:bg-orange-950/20" : "border-border hover-elevate"
                }`}
                data-testid={`button-vehicle-${vt.id}`}
              >
                <img src={imgSrc} alt={tVehicleName(vt.type)} className="w-16 h-12 object-contain" />
                <span className={`text-xs font-medium text-center ${isSelected ? "text-orange-600 dark:text-orange-400" : "text-foreground"}`}>
                  {tVehicleName(vt.type)}
                </span>
              </button>
            );
          })}
        </div>
        {renderError("vehicleTypeId")}
      </div>

      <div className="space-y-2">
        <Label>{regional.licensePlateLabel} *</Label>
        <Input
          placeholder={regional.licensePlatePlaceholder}
          value={formData.licensePlate}
          onChange={(e) => updateField("licensePlate", e.target.value.toUpperCase())}
          data-testid="input-license-plate"
          className={errors.licensePlate ? "border-destructive" : ""}
        />
        {renderError("licensePlate")}
      </div>

      <div className="space-y-2">
        <Label>Modelo do Veículo *</Label>
        <Input
          placeholder="Ex: Fiat Fiorino, VW Saveiro..."
          value={formData.vehicleModel}
          onChange={(e) => updateField("vehicleModel", e.target.value)}
          data-testid="input-vehicle-model"
          className={errors.vehicleModel ? "border-destructive" : ""}
        />
        {renderError("vehicleModel")}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Ano *</Label>
          <Input
            placeholder="2024"
            value={formData.vehicleYear}
            onChange={(e) => updateField("vehicleYear", e.target.value.replace(/\D/g, "").slice(0, 4))}
            data-testid="input-vehicle-year"
            maxLength={4}
            className={errors.vehicleYear ? "border-destructive" : ""}
          />
          {renderError("vehicleYear")}
        </div>
        <div className="space-y-2">
          <Label>Cor *</Label>
          <Input
            placeholder="Branco, Preto, Prata..."
            value={formData.vehicleColor}
            onChange={(e) => updateField("vehicleColor", e.target.value)}
            data-testid="input-vehicle-color"
            className={errors.vehicleColor ? "border-destructive" : ""}
          />
          {renderError("vehicleColor")}
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <Camera className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium">Foto de Perfil *</span>
      </div>
      {renderFileUpload("profilePhotoUrl", "Sua foto (rosto visível)", profilePhotoRef, "image/*")}

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{regional.driverLicenseLabel} *</span>
        </div>
        {renderFileUpload("driverLicenseUrl", `Upload da ${regional.driverLicenseLabel}`, driverLicenseRef)}
      </div>

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{regional.vehicleRegistrationLabel} *</span>
        </div>
        {renderFileUpload("vehicleRegistrationUrl", `Upload do ${regional.vehicleRegistrationLabel}`, vehicleRegRef)}
      </div>

      <div className="border-t pt-5">
        <div className="flex items-center gap-2 mb-2">
          <Video className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Vídeo de Verificação *</span>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Grave um vídeo curto dizendo seu nome completo claramente (máx. 10 segundos).
        </p>

        {formData.verificationVideoUrl ? (
          <div className="space-y-2">
            <div className="relative rounded-md overflow-hidden bg-black">
              <video
                src={recordedVideoUrl || formData.verificationVideoUrl}
                controls
                className="w-full max-h-48 object-contain"
                data-testid="video-preview"
              />
            </div>
            <div className="flex items-center gap-2">
              <p className="text-sm text-green-600 flex-1">Vídeo enviado</p>
              <Button
                variant="ghost"
                size="icon"
                data-testid="button-remove-video"
                onClick={() => {
                  if (recordedVideoUrl) URL.revokeObjectURL(recordedVideoUrl);
                  updateField("verificationVideoUrl", "");
                  setRecordedVideoUrl(null);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : showCamera ? (
          <div className="space-y-3">
            <div className="relative rounded-md overflow-hidden bg-black">
              <video ref={videoRef} muted playsInline className="w-full max-h-48 object-cover" data-testid="camera-preview" />
              {isRecording && (
                <div className="absolute top-2 right-2 flex items-center gap-2 bg-red-600 text-white text-xs px-2 py-1 rounded-full">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  {recordingTime}s
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {!isRecording ? (
                <Button onClick={startRecording} className="flex-1 gap-2" data-testid="button-start-recording">
                  <Video className="w-4 h-4" />
                  Iniciar Gravação
                </Button>
              ) : (
                <Button onClick={stopRecording} variant="destructive" className="flex-1 gap-2" data-testid="button-stop-recording">
                  Parar ({recordingTime}s)
                </Button>
              )}
              <Button variant="outline" onClick={() => { stopRecording(); stopCamera(); }} data-testid="button-cancel-camera">
                Cancelar
              </Button>
            </div>
          </div>
        ) : uploading.verificationVideoUrl ? (
          <div className="flex items-center gap-2 p-4 border rounded-md">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm">Enviando vídeo...</span>
          </div>
        ) : (
          <Button variant="outline" className="w-full gap-2" onClick={startCamera} data-testid="button-open-camera">
            <Camera className="w-4 h-4" />
            Abrir Câmera para Gravar
          </Button>
        )}
        {renderError("verificationVideoUrl")}
      </div>
    </div>
  );

  const renderStep5 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">Dados Pessoais</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">Nome</div>
          <div data-testid="review-name">{user?.firstName} {user?.lastName}</div>
          <div className="text-muted-foreground">E-mail</div>
          <div data-testid="review-email">{user?.email}</div>
          <div className="text-muted-foreground">Telefone</div>
          <div data-testid="review-phone">{formData.phone}</div>
          <div className="text-muted-foreground">{regional.documentLabel}</div>
          <div data-testid="review-document">{formData.document}</div>
          <div className="text-muted-foreground">Data de Nascimento</div>
          <div data-testid="review-dob">{formData.dateOfBirth}</div>
          {formData.emergencyContactName && (
            <>
              <div className="text-muted-foreground">Contato de Emergência</div>
              <div data-testid="review-emergency">{formData.emergencyContactName} - {formData.emergencyContactPhone}</div>
            </>
          )}
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">Endereço</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">{regional.addressLabel}</div>
          <div data-testid="review-address">{formData.streetAddress}, {formData.addressNumber}</div>
          <div className="text-muted-foreground">Bairro</div>
          <div data-testid="review-neighborhood">{formData.neighborhood}</div>
          <div className="text-muted-foreground">{regional.cityLabel}</div>
          <div data-testid="review-city">{formData.city}</div>
          <div className="text-muted-foreground">{regional.stateLabel}</div>
          <div data-testid="review-state">{formData.state}</div>
          <div className="text-muted-foreground">{regional.postalCodeLabel}</div>
          <div data-testid="review-zip">{formData.zipCode}</div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">Veículo</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">Tipo</div>
          <div data-testid="review-vehicle-type">{selectedVehicleType ? tVehicleName(selectedVehicleType.type) : "—"}</div>
          <div className="text-muted-foreground">{regional.licensePlateLabel}</div>
          <div data-testid="review-plate">{formData.licensePlate}</div>
          <div className="text-muted-foreground">Modelo</div>
          <div data-testid="review-model">{formData.vehicleModel}</div>
          <div className="text-muted-foreground">Ano</div>
          <div data-testid="review-year">{formData.vehicleYear}</div>
          <div className="text-muted-foreground">Cor</div>
          <div data-testid="review-color">{formData.vehicleColor}</div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">Documentos</h3>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="text-muted-foreground">Foto de Perfil</div>
          <div data-testid="review-photo">{formData.profilePhotoUrl ? <CheckCircle2 className="w-4 h-4 text-green-500 inline" /> : "—"}</div>
          <div className="text-muted-foreground">{regional.driverLicenseLabel}</div>
          <div data-testid="review-license">{formData.driverLicenseUrl ? <CheckCircle2 className="w-4 h-4 text-green-500 inline" /> : "—"}</div>
          <div className="text-muted-foreground">{regional.vehicleRegistrationLabel}</div>
          <div data-testid="review-registration">{formData.vehicleRegistrationUrl ? <CheckCircle2 className="w-4 h-4 text-green-500 inline" /> : "—"}</div>
          <div className="text-muted-foreground">Vídeo de Verificação</div>
          <div data-testid="review-video">{formData.verificationVideoUrl ? <CheckCircle2 className="w-4 h-4 text-green-500 inline" /> : "—"}</div>
        </div>
      </div>

      <div className="border-t pt-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="confirm"
            checked={confirmChecked}
            onCheckedChange={(checked) => setConfirmChecked(!!checked)}
            data-testid="checkbox-confirm"
          />
          <label htmlFor="confirm" className="text-sm text-foreground cursor-pointer leading-snug">
            Confirmo que todas as informações fornecidas são verdadeiras e precisas.
          </label>
        </div>
      </div>
    </div>
  );

  const stepRenderers = [renderStep1, renderStep2, renderStep3, renderStep4, renderStep5];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/30 flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex justify-center">
          <Link href="/">
            <img src={maavLogo} alt="MAAV Logistics" className="h-12 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity" data-testid="img-onboarding-logo" />
          </Link>
        </div>

        <h1 className="text-xl font-bold text-center text-foreground" data-testid="text-onboarding-title">
          Complete seu Cadastro
        </h1>

        {renderProgressBar()}

        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2" data-testid="text-step-title">
            {(() => { const Icon = STEP_ICONS[currentStep]; return <Icon className="w-5 h-5 text-primary" />; })()}
            {STEP_LABELS[currentStep]}
          </h2>

          {stepRenderers[currentStep]()}

          <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t">
            {currentStep > 0 ? (
              <Button variant="outline" onClick={handleBack} data-testid="button-back" className="gap-1">
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            ) : (
              <div />
            )}

            {currentStep < 4 ? (
              <Button onClick={handleNext} data-testid="button-next" className="gap-1">
                Próximo
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={!confirmChecked || isSubmitting}
                data-testid="button-submit"
                className="gap-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Enviar Cadastro
                  </>
                )}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
