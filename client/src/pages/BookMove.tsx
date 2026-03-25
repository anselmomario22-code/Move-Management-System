import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateMove } from "@/hooks/use-moves";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { LocationInput } from "@/components/LocationInput";
import { DateInput } from "@/components/DateInput";
import { formatDate } from "@/lib/date-format";
import { GoogleMap, DirectionsRenderer } from "@react-google-maps/api";
import { useGoogleMaps } from "@/hooks/use-google-maps";
import { ArrowLeft, ArrowDown, ArrowRight, MapPin, Calendar as CalendarIcon, Package, Bike, Car, Truck, Check, Loader2, LogIn, CreditCard, QrCode, Copy, CheckCircle2, Mail, Lock, Eye, EyeOff, LayoutDashboard, CircleDot, Flag, Smartphone, Wallet, FileText, Ruler, Weight, Sparkles, Navigation, Clock, Camera, ImagePlus, X, User, AlertTriangle, Banknote, Building2, Globe, AlertCircle, ChevronDown, ShieldCheck } from "lucide-react";
import { SiApplepay, SiGooglepay } from "react-icons/si";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency, getCurrencySymbol, getUserCurrencyCode, getUserCountryCode, getResolvedCountryCode, onCurrencyDetected } from "@/lib/currency";
import { getRegionalConfig, applyPhoneMask } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { useTranslation, tVehicleName, tVehicleDesc } from "@/lib/i18n";
import { validatePassword, checkPasswordStrength, getPasswordRequirements } from "@/lib/password-validation";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";
import vehicleMotorcycleImg from "@assets/images/vehicle-motorcycle.png";
import vehicleSedanImg from "@assets/images/vehicle-sedan.png";
import vehicleMinivanImg from "@assets/images/vehicle-minivan.png";
import vehiclePanelvanImg from "@assets/images/vehicle-panelvan.png";
import vehicleRefrigeratedImg from "@assets/images/vehicle-refrigerated.png";
import vehicleLightTruckImg from "@assets/images/vehicle-light-truck.png";
import vehicleMediumTruckImg from "@assets/images/vehicle-medium-truck.png";
import vehicleHeavyTruckImg from "@assets/images/vehicle-heavy-truck.png";
import vehicleFreezerImg from "@assets/images/vehicle-freezer.png";

function createFormSchema(t: (key: any) => string) {
  return z.object({
    vehicleTypeId: z.number().min(1, t("booking.selectError")),
    pickupAddress: z.string().min(5, t("booking.pickup")),
    pickupNumber: z.string().min(1, t("booking.numberRequired")),
    pickupComplement: z.string().optional().default(""),
    pickupLat: z.number().optional(),
    pickupLng: z.number().optional(),
    dropoffAddress: z.string().min(5, t("booking.dropoff")),
    dropoffNumber: z.string().min(1, t("booking.numberRequired")),
    dropoffComplement: z.string().optional().default(""),
    dropoffLat: z.number().optional(),
    dropoffLng: z.number().optional(),
    pickupContactName: z.string().min(2, t("booking.pickupContactNameRequired")).optional().or(z.literal("")),
    pickupContactPhone: z.string().min(8, t("booking.pickupContactPhoneRequired")).optional().or(z.literal("")),
    pickupContactEmail: z.string().email(t("validation.invalidEmail")).optional().or(z.literal("")),
    receiverName: z.string().min(2, t("booking.receiverNameRequired")).optional().or(z.literal("")),
    receiverPhone: z.string().min(8, t("booking.receiverPhoneRequired")).optional().or(z.literal("")),
    receiverEmail: z.string().email(t("validation.invalidEmail")).optional().or(z.literal("")),
    scheduledDate: z.string().optional(),
    isImmediate: z.boolean().default(true),
    description: z.string().optional(),
    itemCount: z.number().min(1).default(1),
    requiresHelper: z.boolean().default(false),
    helpersCount: z.number().min(0).max(10).default(1),
    cargoWeightKg: z.number().min(0).optional(),
    cargoLengthCm: z.number().min(0).optional(),
    cargoWidthCm: z.number().min(0).optional(),
    cargoHeightCm: z.number().min(0).optional(),
    distanceKm: z.number().optional(),
    guestFirstName: z.string().min(2, t("validation.nameMinChars")).optional().or(z.literal("")),
    guestLastName: z.string().min(2, t("validation.lastNameMinChars")).optional().or(z.literal("")),
    guestEmail: z.string().email(t("validation.invalidEmail")).optional().or(z.literal("")),
    guestPhone: z.string().min(8, t("validation.phoneMinDigits")).optional().or(z.literal("")),
    guestWhatsapp: z.string().optional(),
    guestPassword: z.string().min(8, t("validation.passwordMinLength")).optional().or(z.literal("")),
    guestPasswordConfirm: z.string().optional().or(z.literal("")),
  }).refine(
    (data) => data.isImmediate || (data.scheduledDate && data.scheduledDate.length > 0),
    {
      message: t("booking.selectScheduleError"),
      path: ["scheduledDate"],
    }
  );
}

type BookingForm = z.infer<ReturnType<typeof createFormSchema>>;

type PaymentMethod = "pix" | "card" | "boleto" | "apple_pay" | "google_pay" | "bank_transfer" | "wire_transfer";

function parseMaxVolume(maxVolume: string | null | undefined): { l: number; w: number; h: number } | null {
  if (!maxVolume) return null;
  const meterMatch = maxVolume.match(/([\d.]+)\s*m\s*[x×]\s*([\d.]+)\s*m\s*[x×]\s*([\d.]+)\s*m/i);
  if (meterMatch) {
    return { l: parseFloat(meterMatch[1]) * 100, w: parseFloat(meterMatch[2]) * 100, h: parseFloat(meterMatch[3]) * 100 };
  }
  const cmMatch = maxVolume.match(/([\d.]+)\s*[x×]\s*([\d.]+)\s*[x×]\s*([\d.]+)\s*cm/i);
  if (cmMatch) {
    return { l: parseFloat(cmMatch[1]), w: parseFloat(cmMatch[2]), h: parseFloat(cmMatch[3]) };
  }
  const plainMatch = maxVolume.match(/([\d.]+)\s*[x×]\s*([\d.]+)\s*[x×]\s*([\d.]+)/i);
  if (plainMatch) {
    return { l: parseFloat(plainMatch[1]), w: parseFloat(plainMatch[2]), h: parseFloat(plainMatch[3]) };
  }
  return null;
}

const vehicleImages: Record<string, string> = {
  motorcycle: vehicleMotorcycleImg,
  sedan: vehicleSedanImg,
  minivan: vehicleMinivanImg,
  panelvan: vehiclePanelvanImg,
  refrigerated_van: vehicleRefrigeratedImg,
  freezer: vehicleFreezerImg,
  light_truck: vehicleLightTruckImg,
  medium_truck: vehicleMediumTruckImg,
  heavy_truck: vehicleHeavyTruckImg,
};

const vehicleIcons: Record<string, any> = {
  motorcycle: Bike,
  sedan: Car,
  minivan: Truck,
  panelvan: Truck,
  refrigerated_van: Truck,
  freezer: Truck,
  light_truck: Truck,
  medium_truck: Truck,
  heavy_truck: Truck,
};

const vehicleMaxHelpers: Record<string, number> = {
  motorcycle: 0,
  sedan: 1,
  minivan: 2,
  panelvan: 2,
  refrigerated_van: 2,
  freezer: 2,
  light_truck: 3,
  medium_truck: 4,
  heavy_truck: 5,
};

export default function BookMove() {
  const [step, setStep] = useState(0);
  const [, setLocation] = useLocation();
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  const createMove = useCreateMove();
  const { data: allVehicleTypes, isLoading: loadingVehicles } = useVehicleTypes();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { toast } = useToast();
  const [countryCode, setCountryCode] = useState(getUserCountryCode());
  const { isLoaded: googleMapsLoaded } = useGoogleMaps();

  useEffect(() => {
    getResolvedCountryCode().then(code => {
      setCountryCode(code);
    });
  }, []);

  const serviceType = new URLSearchParams(window.location.search).get("service");
  const vehicleTypes = useMemo(() => {
    if (!allVehicleTypes) return allVehicleTypes;
    if (serviceType === "cargo" || serviceType === "moving") {
      return allVehicleTypes.filter(vt => ["light_truck", "medium_truck", "heavy_truck", "refrigerated_van"].includes(vt.type));
    }
    if (serviceType === "packages") {
      return allVehicleTypes.filter(vt => ["motorcycle", "sedan", "light_truck"].includes(vt.type));
    }
    return allVehicleTypes;
  }, [allVehicleTypes, serviceType]);
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);

  const [guestPhoneCountry, setGuestPhoneCountry] = useState(countryCode || "BR");
  const [guestWhatsappCountry, setGuestWhatsappCountry] = useState(countryCode || "BR");
  const [guestWhatsappSameAsPhone, setGuestWhatsappSameAsPhone] = useState(false);
  const [pickupContactPhoneCountry, setPickupContactPhoneCountry] = useState(countryCode || "BR");
  const [receiverPhoneCountry, setReceiverPhoneCountry] = useState(countryCode || "BR");
  const [showPickupContact, setShowPickupContact] = useState(false);
  const [showReceiverContact, setShowReceiverContact] = useState(false);
  const [startedAsGuest, setStartedAsGuest] = useState(!user);
  const isGuestFlow = startedAsGuest;

  const GUEST_STEPS = [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), t("booking.stepYourData"), t("booking.stepVerification"), t("payment.reviewAndPay")];
  const LOGGED_STEPS = [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), t("booking.stepReview"), t("payment.reviewAndPay")];
  const STEPS = isGuestFlow ? GUEST_STEPS : LOGGED_STEPS;
  const lastStep = STEPS.length - 1;

  const GUEST_DATA_STEP = 3;
  const GUEST_VERIFY_STEP = 4;
  const GUEST_REVIEW_STEP = 5;
  const LOGGED_REVIEW_STEP = 3;
  const LOGGED_PAYMENT_STEP = 4;

  const form = useForm<BookingForm>({
    resolver: zodResolver(createFormSchema(t)),
    defaultValues: {
      vehicleTypeId: 0,
      pickupAddress: "",
      pickupNumber: "",
      pickupComplement: "",
      pickupLat: undefined,
      pickupLng: undefined,
      dropoffAddress: "",
      dropoffNumber: "",
      dropoffComplement: "",
      dropoffLat: undefined,
      dropoffLng: undefined,
      pickupContactName: "",
      pickupContactPhone: "",
      pickupContactEmail: "",
      receiverName: "",
      receiverPhone: "",
      receiverEmail: "",
      scheduledDate: "",
      isImmediate: true,
      description: "",
      itemCount: 1,
      requiresHelper: false,
      helpersCount: 1,
      cargoWeightKg: undefined,
      cargoLengthCm: undefined,
      cargoWidthCm: undefined,
      cargoHeightCm: undefined,
      distanceKm: 10,
      guestFirstName: "",
      guestLastName: "",
      guestEmail: "",
      guestPhone: "",
      guestWhatsapp: "",
      guestPassword: "",
      guestPasswordConfirm: "",
    },
  });

  const selectedVehicleId = form.watch("vehicleTypeId");
  const requiresHelper = form.watch("requiresHelper");
  const helpersCount = form.watch("helpersCount");
  const itemCount = form.watch("itemCount");
  const isImmediate = form.watch("isImmediate");
  const scheduledDateValue = form.watch("scheduledDate");
  const [priceCurrency, setPriceCurrency] = useState(getUserCurrencyCode());
  const [helperFeeEach, setHelperFeeEach] = useState(0);
  const [helperCurrency, setHelperCurrency] = useState(getUserCurrencyCode());

  useEffect(() => {
    onCurrencyDetected(() => {
      const detected = getUserCurrencyCode();
      setPriceCurrency(prev => prev !== detected ? detected : prev);
      setHelperCurrency(prev => prev !== detected ? detected : prev);
    });
    fetch("/api/geo/currency")
      .then(r => r.json())
      .then(data => {
        if (data.currency) {
          setPriceCurrency(data.currency);
          setHelperCurrency(data.currency);
        }
      })
      .catch(() => {});
  }, []);
  const [isCalculating, setIsCalculating] = useState(false);

  const [guestMoveId, setGuestMoveId] = useState<number | null>(null);
  const [guestTrackingCode, setGuestTrackingCode] = useState<string | null>(null);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationCodeFromServer, setVerificationCodeFromServer] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginInBooking, setShowLoginInBooking] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [loginEmailError, setLoginEmailError] = useState("");
  const [receiverEmailError, setReceiverEmailError] = useState("");
  const [guestEmailError, setGuestEmailError] = useState("");

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateEmailValue = (value: string) => {
    return !value || emailRegex.test(value);
  };

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [boletoData, setBoletoData] = useState<{ barcode?: string; digitableLine?: string; dueDate?: string } | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [paymentStep, setPaymentStep] = useState<"select" | "processing" | "success">("select");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const [suggestedVehicleId, setSuggestedVehicleId] = useState<number | null>(null);
  const [cargoItems, setCargoItems] = useState<Array<{ weightKg?: number; lengthCm?: number; widthCm?: number; heightCm?: number }>>([{}]);
  const [wantsInsurance, setWantsInsurance] = useState(false);
  const [invoiceValue, setInvoiceValue] = useState<number | undefined>(undefined);
  const [insurancePercentage, setInsurancePercentage] = useState(0);
  const [showCargoWarning, setShowCargoWarning] = useState(false);
  const [showHelperWarning, setShowHelperWarning] = useState(false);
  const [showSameAddressWarning, setShowSameAddressWarning] = useState(false);
  const [cargoWarningDetails, setCargoWarningDetails] = useState<string[]>([]);
  const [pendingNextStep, setPendingNextStep] = useState(false);
  const [directionsResult, setDirectionsResult] = useState<google.maps.DirectionsResult | null>(null);
  const [routeDistance, setRouteDistance] = useState<number | null>(null);
  const [routeDuration, setRouteDuration] = useState<number | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [cargoPhotoUrl, setCargoPhotoUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const cargoFileRef = useRef<HTMLInputElement>(null);
  const cargoCameraRef = useRef<HTMLInputElement>(null);

  const handleCargoPhotoUpload = useCallback(async (file: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    setIsUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload-public", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setCargoPhotoUrl(data.url);
      }
    } catch {} finally {
      setIsUploadingPhoto(false);
    }
  }, []);

  useEffect(() => {
    const countryCode = getUserCountryCode();
    const detectedCurrency = getUserCurrencyCode();
    const url = `/api/helper-pricing?country=${countryCode}`;
    fetch(url, { headers: { "X-Currency": detectedCurrency } })
      .then(r => r.json())
      .then(data => {
        if (data.helperFeeEach) setHelperFeeEach(data.helperFeeEach);
        if (data.currency) setHelperCurrency(data.currency);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/settings/cargo_insurance_percentage")
      .then(r => r.json())
      .then(data => {
        if (data.value) setInsurancePercentage(parseFloat(data.value));
      })
      .catch(() => {});
  }, []);

  const insuranceCost = useMemo(() => {
    if (!wantsInsurance || !invoiceValue || insurancePercentage <= 0) return 0;
    return Math.round(invoiceValue * (insurancePercentage / 100));
  }, [wantsInsurance, invoiceValue, insurancePercentage]);

  const totalWithInsurance = useMemo(() => {
    return estimatedPrice + insuranceCost;
  }, [estimatedPrice, insuranceCost]);

  const calculatePriceMutation = useMutation({
    mutationFn: async (params: { vehicleTypeId: number; distanceKm: number; requiresHelper: boolean; helpersCount: number; scheduledDate?: string }) => {
      const res = await apiRequest("POST", "/api/moves/calculate-price", params);
      return res.json();
    },
    onSuccess: (data) => {
      setEstimatedPrice(data.price);
      setPriceCurrency(data.currency || getUserCurrencyCode());
      setIsCalculating(false);
    },
    onError: () => {
      setIsCalculating(false);
    },
  });

  useEffect(() => {
    if (selectedVehicleId && selectedVehicleId > 0) {
      setIsCalculating(true);
      const distanceKm = form.getValues("distanceKm") || 10;
      const scheduledDate = form.getValues("scheduledDate");
      const hCount = requiresHelper ? (helpersCount || 1) : 0;
      calculatePriceMutation.mutate({
        vehicleTypeId: selectedVehicleId,
        distanceKm,
        requiresHelper: requiresHelper || false,
        helpersCount: hCount,
        scheduledDate: scheduledDate || undefined,
      });
    }
  }, [selectedVehicleId, requiresHelper, helpersCount]);

  const pickupLat = form.watch("pickupLat");
  const pickupLng = form.watch("pickupLng");
  const dropoffLat = form.watch("dropoffLat");
  const dropoffLng = form.watch("dropoffLng");

  useEffect(() => {
    const count = itemCount || 1;
    setCargoItems(prev => {
      if (prev.length === count) return prev;
      if (prev.length < count) {
        return [...prev, ...Array(count - prev.length).fill(null).map(() => ({}))];
      }
      return prev.slice(0, count);
    });
  }, [itemCount]);

  const updateCargoItem = useCallback((index: number, field: string, value: number | undefined) => {
    setCargoItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }, []);

  const aggregatedCargo = useMemo(() => {
    let totalWeight = 0;
    let maxLength = 0;
    let maxWidth = 0;
    let maxHeight = 0;
    let hasAnyData = false;
    for (const item of cargoItems) {
      if (item.weightKg) { totalWeight += item.weightKg; hasAnyData = true; }
      if (item.lengthCm) { maxLength = Math.max(maxLength, item.lengthCm); hasAnyData = true; }
      if (item.widthCm) { maxWidth = Math.max(maxWidth, item.widthCm); hasAnyData = true; }
      if (item.heightCm) { maxHeight = Math.max(maxHeight, item.heightCm); hasAnyData = true; }
    }
    return { totalWeight, maxLength, maxWidth, maxHeight, hasAnyData };
  }, [cargoItems]);

  useEffect(() => {
    form.setValue("cargoWeightKg", aggregatedCargo.totalWeight || undefined);
    form.setValue("cargoLengthCm", aggregatedCargo.maxLength || undefined);
    form.setValue("cargoWidthCm", aggregatedCargo.maxWidth || undefined);
    form.setValue("cargoHeightCm", aggregatedCargo.maxHeight || undefined);
  }, [aggregatedCargo]);

  useEffect(() => {
    if (!vehicleTypes || vehicleTypes.length === 0) return;
    const { totalWeight, maxLength, maxWidth, maxHeight, hasAnyData } = aggregatedCargo;
    if (!hasAnyData) {
      setSuggestedVehicleId(null);
      return;
    }
    const sorted = [...vehicleTypes].sort((a, b) => (a.maxWeight || 0) - (b.maxWeight || 0));
    let best: typeof sorted[0] | null = null;
    for (const vt of sorted) {
      const maxW = vt.maxWeight || 0;
      if (totalWeight > 0 && maxW < totalWeight) continue;
      const dims = parseMaxVolume(vt.maxVolume);
      if (dims) {
        let dimExceeds = false;
        if (maxLength > 0 && maxLength > dims.l) dimExceeds = true;
        if (maxWidth > 0 && maxWidth > dims.w) dimExceeds = true;
        if (maxHeight > 0 && maxHeight > dims.h) dimExceeds = true;
        if (dimExceeds) continue;
      }
      best = vt;
      break;
    }
    setSuggestedVehicleId(best ? best.id : null);
  }, [aggregatedCargo, vehicleTypes]);

  useEffect(() => {
    if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) {
      setDirectionsResult(null);
      setRouteDistance(null);
      setRouteDuration(null);
      return;
    }
    if (!googleMapsLoaded) return;
    setIsLoadingRoute(true);
    const directionsService = new google.maps.DirectionsService();
    directionsService.route(
      {
        origin: { lat: pickupLat, lng: pickupLng },
        destination: { lat: dropoffLat, lng: dropoffLng },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result) {
          setDirectionsResult(result);
          const leg = result.routes[0]?.legs[0];
          if (leg) {
            const distKm = Math.round(((leg.distance?.value || 0) / 1000) * 10) / 10;
            const durMin = Math.round((leg.duration?.value || 0) / 60);
            setRouteDistance(distKm);
            setRouteDuration(durMin);
            form.setValue("distanceKm", distKm);
          }
        } else {
          setDirectionsResult(null);
        }
        setIsLoadingRoute(false);
      }
    );
  }, [pickupLat, pickupLng, dropoffLat, dropoffLng, googleMapsLoaded]);

  const guestBookingMutation = useMutation({
    mutationFn: async (bookingData: any) => {
      const res = await apiRequest("POST", "/api/moves/guest-booking", bookingData);
      return res.json();
    },
  });

  const guestPayMutation = useMutation({
    mutationFn: async ({ moveId, method, email }: { moveId: number; method: PaymentMethod; email: string }) => {
      const res = await apiRequest("POST", `/api/moves/${moveId}/guest-pay`, { method, email, countryCode });
      return res.json();
    },
  });

  const guestConfirmMutation = useMutation({
    mutationFn: async ({ paymentId, email }: { paymentId: number; email: string }) => {
      const res = await apiRequest("POST", `/api/payments/${paymentId}/guest-confirm`, { email });
      return res.json();
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string; email: string; password: string; phone: string; whatsapp?: string; countryCode?: string }) => {
      const res = await apiRequest("POST", "/api/auth/register", data);
      return res.json();
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async (data: { email: string; code: string; countryCode?: string }) => {
      const res = await apiRequest("POST", "/api/auth/verify-email", data);
      return res.json();
    },
  });

  const resendCodeMutation = useMutation({
    mutationFn: async (data: { email: string; countryCode?: string }) => {
      const res = await apiRequest("POST", "/api/auth/resend-code", data);
      return res.json();
    },
  });

  const handleRegister = async () => {
    const data = form.getValues();

    const errors: string[] = [];
    if (!data.guestFirstName || data.guestFirstName.length < 2) {
      errors.push(t("validation.nameRequired"));
      form.setError("guestFirstName", { message: t("validation.nameMinChars") });
    }
    if (!data.guestLastName || data.guestLastName.length < 2) {
      errors.push(t("validation.lastNameRequired"));
      form.setError("guestLastName", { message: t("validation.lastNameMinChars") });
    }
    if (!data.guestEmail || !data.guestEmail.includes('@')) {
      errors.push(t("validation.emailRequired"));
      form.setError("guestEmail", { message: t("validation.emailRequired") });
    } else if (!validateEmailValue(data.guestEmail)) {
      errors.push(t("validation.emailInvalid"));
      form.setError("guestEmail", { message: t("validation.emailInvalid") });
      setGuestEmailError(t("validation.emailInvalid"));
    }
    if (!data.guestPhone || data.guestPhone.length < 8) {
      errors.push(t("validation.phoneRequired"));
      form.setError("guestPhone", { message: t("validation.phoneMinDigits") });
    }
    if (!data.guestPassword) {
      errors.push(t("validation.passwordRequired"));
      form.setError("guestPassword", { message: t("validation.passwordRequired") });
    } else {
      const pwdErrors = validatePassword(data.guestPassword, t);
      if (pwdErrors.length > 0) {
        errors.push(pwdErrors[0]);
        form.setError("guestPassword", { message: pwdErrors[0] });
      }
    }
    if (data.guestPassword !== data.guestPasswordConfirm) {
      errors.push(t("validation.passwordsMismatch"));
      form.setError("guestPasswordConfirm", { message: t("validation.passwordsMismatch") });
    }

    if (errors.length > 0) return false;

    setIsRegistering(true);
    try {
      const whatsappVal = guestWhatsappSameAsPhone
        ? getFullPhoneNumber(data.guestPhone!, guestPhoneCountry)
        : (data.guestWhatsapp ? getFullPhoneNumber(data.guestWhatsapp, guestWhatsappCountry) : undefined);
      const result = await registerMutation.mutateAsync({
        firstName: data.guestFirstName!,
        lastName: data.guestLastName!,
        email: data.guestEmail!,
        password: data.guestPassword!,
        phone: getFullPhoneNumber(data.guestPhone!, guestPhoneCountry),
        whatsapp: whatsappVal,
        countryCode,
      });

      setRegisteredEmail(data.guestEmail!);
      setVerificationCodeFromServer(result.verificationCode);
      setIsRegistering(false);
      return true;
    } catch (error: any) {
      setIsRegistering(false);
      toast({
        title: t("toast.accountCreateError"),
        description: error.message || t("toast.tryAgain"),
        variant: "destructive",
      });
      return false;
    }
  };

  const handleVerifyEmail = async () => {
    if (!registeredEmail || verificationCode.length !== 6) return;

    setIsVerifying(true);
    try {
      await verifyEmailMutation.mutateAsync({
        email: registeredEmail,
        code: verificationCode,
        countryCode,
      });

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });

      toast({
        title: t("toast.emailVerified"),
        description: t("toast.emailVerifiedDesc"),
      });

      await createBookingAfterVerification();

      setIsVerifying(false);
      setStep(GUEST_REVIEW_STEP);
    } catch (error: any) {
      setIsVerifying(false);
      toast({
        title: t("toast.verificationError"),
        description: error.message || t("toast.invalidCode"),
        variant: "destructive",
      });
    }
  };

  const handleResendCode = async () => {
    if (!registeredEmail) return;
    try {
      const result = await resendCodeMutation.mutateAsync({ email: registeredEmail, countryCode });
      setVerificationCodeFromServer(result.verificationCode);
      toast({ title: t("toast.codeResent"), description: t("toast.codeResentDesc") });
    } catch (error: any) {
      toast({ title: t("toast.resendError"), description: error.message || t("toast.resendErrorDesc"), variant: "destructive" });
    }
  };

  const handleBookingLogin = async () => {
    if (!loginEmail || !loginPassword) {
      toast({
        title: t("login.requiredFields"),
        description: t("login.fillEmailPassword"),
        variant: "destructive",
      });
      return;
    }

    if (loginEmail && !validateEmailValue(loginEmail)) {
      setLoginEmailError("E-mail inválido - deve conter @");
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Language": localStorage.getItem("maav-locale") || navigator.language || "en" },
        credentials: "include",
        body: JSON.stringify({ email: loginEmail, password: loginPassword, loginType: "customer" }),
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
        description: t("booking.loginSuccessReview"),
      });

      setStartedAsGuest(false);
      setShowLoginInBooking(false);
      setStep(3);
    } catch (err) {
      toast({
        title: t("login.error"),
        description: t("toast.tryAgain"),
        variant: "destructive",
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const createBookingAfterVerification = async () => {
    const data = form.getValues();
    const finalIsImmediate = !data.scheduledDate || data.scheduledDate === "";

    setIsCreatingBooking(true);
    try {
      const result = await guestBookingMutation.mutateAsync({
        firstName: data.guestFirstName,
        lastName: data.guestLastName,
        email: data.guestEmail,
        phone: getFullPhoneNumber(data.guestPhone || "", guestPhoneCountry),
        whatsapp: guestWhatsappSameAsPhone
          ? getFullPhoneNumber(data.guestPhone || "", guestPhoneCountry)
          : getFullPhoneNumber(data.guestWhatsapp || data.guestPhone || "", data.guestWhatsapp ? guestWhatsappCountry : guestPhoneCountry),
        vehicleTypeId: data.vehicleTypeId,
        pickupAddress: data.pickupAddress,
        pickupDetails: [data.pickupNumber, data.pickupComplement].filter(Boolean).join(", ") || null,
        pickupLat: data.pickupLat || null,
        pickupLng: data.pickupLng || null,
        dropoffAddress: data.dropoffAddress,
        dropoffDetails: [data.dropoffNumber, data.dropoffComplement].filter(Boolean).join(", ") || null,
        dropoffLat: data.dropoffLat || null,
        dropoffLng: data.dropoffLng || null,
        pickupContactName: data.pickupContactName || null,
        pickupContactPhone: data.pickupContactPhone || null,
        pickupContactEmail: data.pickupContactEmail || null,
        receiverName: data.receiverName || null,
        receiverPhone: data.receiverPhone || null,
        receiverEmail: data.receiverEmail || null,
        scheduledDate: data.scheduledDate ? data.scheduledDate : null,
        isImmediate: finalIsImmediate,
        description: data.description || null,
        cargoPhotoUrl: cargoPhotoUrl || null,
        itemCount: data.itemCount,
        requiresHelper: data.requiresHelper,
        helpersCount: data.requiresHelper ? (data.helpersCount || 1) : 0,
        distanceKm: data.distanceKm || 10,
        price: totalWithInsurance,
        insuranceCost: wantsInsurance ? insuranceCost : 0,
        invoiceValue: wantsInsurance ? (invoiceValue || 0) : 0,
      });

      setGuestMoveId(result.moveId);
      setGuestTrackingCode(result.trackingCode);
      setIsCreatingBooking(false);
    } catch (error: any) {
      setIsCreatingBooking(false);
      toast({
        title: t("toast.bookingCreateError"),
        description: error.message || t("toast.tryAgain"),
        variant: "destructive",
      });
    }
  };

  const handleGuestPay = async () => {
    if (!selectedPaymentMethod || !guestMoveId) return;
    const email = form.getValues("guestEmail") || registeredEmail || "";

    guestPayMutation.mutate(
      { moveId: guestMoveId, method: selectedPaymentMethod, email },
      {
        onSuccess: (data) => {
          setPaymentId(data.payment.id);

          if (selectedPaymentMethod === "pix" && data.pixCode) {
            setPixCode(data.pixCode);
            setPaymentStep("processing");
            return;
          }

          if (selectedPaymentMethod === "boleto") {
            setBoletoData({
              barcode: data.boletoBarcode,
              digitableLine: data.boletoDigitableLine,
              dueDate: data.dueDate,
            });
            setPaymentStep("processing");
            return;
          }

          if (selectedPaymentMethod === "card" || selectedPaymentMethod === "apple_pay" || selectedPaymentMethod === "google_pay") {
            setPaymentStep("processing");
            return;
          }

          if (selectedPaymentMethod === "bank_transfer" || selectedPaymentMethod === "wire_transfer") {
            setPaymentStep("processing");
            return;
          }
        },
        onError: (error: any) => {
          toast({
            title: t("toast.paymentError"),
            description: error.message || t("toast.paymentErrorDesc"),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleGuestConfirmPayment = () => {
    if (!paymentId) return;
    const email = form.getValues("guestEmail") || registeredEmail || "";

    guestConfirmMutation.mutate(
      { paymentId, email },
      {
        onSuccess: () => {
          setPaymentStep("success");
          toast({ title: t("toast.paymentConfirmed"), description: t("toast.paymentConfirmedDesc") });
        },
        onError: (error: any) => {
          toast({
            title: t("toast.confirmationError"),
            description: error.message || t("toast.confirmationErrorDesc"),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleCopyPix = () => {
    if (pixCode) {
      navigator.clipboard.writeText(pixCode);
      toast({ title: t("toast.copied"), description: t("toast.pixCopied") });
    }
  };

  const [loggedMoveId, setLoggedMoveId] = useState<number | null>(null);
  const [loggedOrderNumber, setLoggedOrderNumber] = useState<string>("");

  const loggedPayMutation = useMutation({
    mutationFn: async ({ moveId, method }: { moveId: number; method: string }) => {
      const res = await apiRequest("POST", `/api/moves/${moveId}/pay`, { method, countryCode });
      return res.json();
    },
  });

  const loggedConfirmMutation = useMutation({
    mutationFn: async ({ paymentId }: { paymentId: number }) => {
      const res = await apiRequest("POST", `/api/payments/${paymentId}/confirm`, {});
      return res.json();
    },
  });

  const handleLoggedPay = async () => {
    if (!selectedPaymentMethod || !loggedMoveId) return;

    loggedPayMutation.mutate(
      { moveId: loggedMoveId, method: selectedPaymentMethod },
      {
        onSuccess: (data) => {
          setPaymentId(data.payment.id);

          if (data.demoConfirmed) {
            setPaymentStep("success");
            return;
          }

          if (selectedPaymentMethod === "pix" && data.pixCode) {
            setPixCode(data.pixCode);
            setPaymentStep("processing");
            return;
          }

          if (selectedPaymentMethod === "boleto") {
            setBoletoData({
              barcode: data.boletoBarcode,
              digitableLine: data.boletoDigitableLine,
              dueDate: data.dueDate,
            });
            setPaymentStep("processing");
            return;
          }

          setPaymentStep("processing");
        },
        onError: (error: any) => {
          toast({
            title: t("toast.paymentError"),
            description: error.message || t("toast.paymentErrorDesc"),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleLoggedConfirmPayment = async () => {
    if (!paymentId) return;

    loggedConfirmMutation.mutate(
      { paymentId },
      {
        onSuccess: () => {
          setPaymentStep("success");
        },
        onError: (error: any) => {
          toast({
            title: t("toast.paymentError"),
            description: error.message || t("toast.paymentErrorDesc"),
            variant: "destructive",
          });
        },
      }
    );
  };

  const onSubmit = async (data: BookingForm) => {
    if (isGuestFlow) return;

    if (step === LOGGED_PAYMENT_STEP) return;

    const finalIsImmediate = !data.scheduledDate || data.scheduledDate === "";

    if (!profile) {
      try {
        await apiRequest("POST", "/api/profiles", { role: "customer" });
        await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      } catch (e: any) {
        const msg = e?.message || "";
        if (!msg.includes("already exists")) {
          toast({ title: t("common.error"), description: msg || t("toast.tryAgain"), variant: "destructive" });
          return;
        }
      }
    }

    createMove.mutate({
      vehicleTypeId: data.vehicleTypeId,
      pickupAddress: data.pickupAddress,
      pickupDetails: [data.pickupNumber, data.pickupComplement].filter(Boolean).join(", ") || null,
      pickupLat: data.pickupLat || null,
      pickupLng: data.pickupLng || null,
      dropoffAddress: data.dropoffAddress,
      dropoffDetails: [data.dropoffNumber, data.dropoffComplement].filter(Boolean).join(", ") || null,
      dropoffLat: data.dropoffLat || null,
      dropoffLng: data.dropoffLng || null,
      pickupContactName: data.pickupContactName || null,
      pickupContactPhone: data.pickupContactPhone || null,
      pickupContactEmail: data.pickupContactEmail || null,
      receiverName: data.receiverName || null,
      receiverPhone: data.receiverPhone || null,
      receiverEmail: data.receiverEmail || null,
      scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : null,
      isImmediate: finalIsImmediate,
      description: data.description || null,
      cargoPhotoUrl: cargoPhotoUrl || null,
      itemCount: data.itemCount,
      requiresHelper: data.requiresHelper,
      helpersCount: data.requiresHelper ? (data.helpersCount || 1) : 0,
      distanceKm: data.distanceKm || 10,
      price: totalWithInsurance,
      insuranceCost: wantsInsurance ? insuranceCost : 0,
      invoiceValue: wantsInsurance ? (invoiceValue || 0) : 0,
      customerId: 0,
    }, {
      onSuccess: (result: any) => {
        setLoggedMoveId(result.id);
        setLoggedOrderNumber(result.orderNumber || "");
        setStep(LOGGED_PAYMENT_STEP);
      },
      onError: (error: any) => {
        toast({ title: t("common.error"), description: error?.message || t("toast.tryAgain"), variant: "destructive" });
      },
    });
  };

  const checkCargoAndHelperWarnings = (): { cargoExceeds: boolean; helperExceeds: boolean; cargoDetails: string[] } => {
    const vehicle = vehicleTypes?.find(v => v.id === selectedVehicleId);
    if (!vehicle) return { cargoExceeds: false, helperExceeds: false, cargoDetails: [] };

    const details: string[] = [];
    let cargoExceeds = false;
    const w = aggregatedCargo.totalWeight;
    const l = aggregatedCargo.maxLength;
    const wi = aggregatedCargo.maxWidth;
    const h = aggregatedCargo.maxHeight;

    if (w > 0 && vehicle.maxWeight && w > vehicle.maxWeight) {
      cargoExceeds = true;
      details.push(t("booking.cargoExceedsWeight").replace("{value}", String(w)).replace("{max}", String(vehicle.maxWeight)));
    }

    const dims = parseMaxVolume(vehicle.maxVolume);
    if (dims && (l > 0 || wi > 0 || h > 0)) {
      if (l > 0 && l > dims.l) {
        cargoExceeds = true;
        details.push(t("booking.cargoExceedsLength").replace("{value}", String(l)).replace("{max}", String(dims.l)));
      }
      if (wi > 0 && wi > dims.w) {
        cargoExceeds = true;
        details.push(t("booking.cargoExceedsWidth").replace("{value}", String(wi)).replace("{max}", String(dims.w)));
      }
      if (h > 0 && h > dims.h) {
        cargoExceeds = true;
        details.push(t("booking.cargoExceedsHeight").replace("{value}", String(h)).replace("{max}", String(dims.h)));
      }
    }

    let helperExceeds = false;
    if (requiresHelper) {
      const maxH = vehicleMaxHelpers[vehicle.type] ?? 10;
      const count = helpersCount || 1;
      if (count > maxH) {
        helperExceeds = true;
      }
    }

    return { cargoExceeds, helperExceeds, cargoDetails: details };
  };

  const proceedToNextStep = () => {
    setStep(s => s + 1);
  };

  const nextStep = async () => {
    let isValid = true;

    if (step === 0) {
      isValid = selectedVehicleId > 0;
      if (!isValid) {
        form.setError("vehicleTypeId", { message: t("booking.selectError") });
      }
    }
    if (step === 1) {
      isValid = await form.trigger(["pickupAddress", "pickupNumber", "dropoffAddress", "dropoffNumber"]);
      if (isValid) {
        const pAddr = (form.getValues("pickupAddress") || "").trim().toLowerCase();
        const dAddr = (form.getValues("dropoffAddress") || "").trim().toLowerCase();
        const pLat = form.getValues("pickupLat");
        const pLng = form.getValues("pickupLng");
        const dLat = form.getValues("dropoffLat");
        const dLng = form.getValues("dropoffLng");
        const textMatch = pAddr === dAddr && pAddr.length > 0;
        const coordMatch = pLat !== undefined && pLng !== undefined && dLat !== undefined && dLng !== undefined &&
          Math.abs(pLat - dLat) < 0.0001 && Math.abs(pLng - dLng) < 0.0001;
        if (textMatch || coordMatch) {
          setShowSameAddressWarning(true);
          return;
        }
      }
    }

    if (step === 2 && isValid) {
      const currentIsImmediate = form.getValues("isImmediate");
      const currentScheduledDate = form.getValues("scheduledDate");
      if (!currentIsImmediate && (!currentScheduledDate || currentScheduledDate.trim() === "")) {
        form.setError("scheduledDate", { message: t("booking.selectScheduleError") });
        return;
      }
      const { cargoExceeds, helperExceeds, cargoDetails } = checkCargoAndHelperWarnings();
      if (cargoExceeds) {
        setCargoWarningDetails(cargoDetails);
        setShowCargoWarning(true);
        setPendingNextStep(helperExceeds);
        return;
      }
      if (helperExceeds) {
        setShowHelperWarning(true);
        return;
      }
    }

    if (step === GUEST_DATA_STEP && isGuestFlow) {
      const registered = await handleRegister();
      if (!registered) return;
    }

    if (isValid) {
      proceedToNextStep();
    }
  };

  const selectedVehicle = vehicleTypes?.find(v => v.id === selectedVehicleId);

  const needsPaymentMethods = (isGuestFlow && step === GUEST_REVIEW_STEP) || (!isGuestFlow && (step === LOGGED_REVIEW_STEP || step === LOGGED_PAYMENT_STEP));
  const { data: availableMethodsData } = useQuery({
    queryKey: ["/api/payment-methods", countryCode],
    queryFn: () => fetch(`/api/payment-methods/${countryCode}`).then(r => r.json()),
    enabled: needsPaymentMethods && !!countryCode,
  });

  const allPaymentMethods: { id: string; label: string; description: string; icon: any }[] = [
    { id: "demo", label: t("payment.demoPayment"), description: t("payment.demoPaymentDesc"), icon: Sparkles },
    { id: "pix", label: "Pix", description: t("payment.pixDesc"), icon: QrCode },
    { id: "bank_transfer", label: t("payment.bankTransfer"), description: t("payment.bankTransferDesc"), icon: Building2 },
    { id: "boleto", label: "Boleto Bancário", description: t("payment.boletoDesc"), icon: FileText },
    { id: "wire_transfer", label: t("payment.wireTransfer"), description: t("payment.wireTransferDesc"), icon: Globe },
    { id: "card", label: t("payment.creditCard"), description: t("payment.creditCardDesc"), icon: CreditCard },
    { id: "apple_pay", label: "Apple Pay", description: t("payment.applePayDesc"), icon: SiApplepay },
    { id: "google_pay", label: "Google Pay", description: t("payment.googlePayDesc"), icon: SiGooglepay },
  ];

  const allowedIds = availableMethodsData?.methods ? [...availableMethodsData.methods, "demo"] : ["demo", "card", "apple_pay", "google_pay"];
  const paymentMethods = allPaymentMethods.filter(m => allowedIds.includes(m.id));

  const formatCardNumber = (value: string) => {
    const nums = value.replace(/\D/g, "").slice(0, 16);
    return nums.replace(/(\d{4})(?=\d)/g, "$1 ");
  };

  const formatCardExpiry = (value: string) => {
    const nums = value.replace(/\D/g, "").slice(0, 4);
    if (nums.length >= 3) return nums.slice(0, 2) + "/" + nums.slice(2);
    return nums;
  };

  return (
    <div className="min-h-screen bg-muted/20 py-8 pb-20">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" className="mb-2 pl-0 hover:bg-transparent hover:text-primary" onClick={() => setLocation("/")} data-testid="button-back-to-home">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("common.backToHomePage")}
          </Button>
          <h1 className="text-2xl sm:text-3xl font-display font-bold" data-testid="text-page-title">{t("booking.title")}</h1>
        </div>

        <div className="mb-6" data-testid="progress-bar">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">{STEPS[step]}</span>
            <span className="text-xs text-muted-foreground">{step + 1}/{STEPS.length}</span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500 ease-out"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        <Card className="border-border shadow-lg">
          <CardContent className="p-4 sm:p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                {step === 0 && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <Truck className="w-5 h-5 text-primary" />
                      {t("booking.selectVehicle")}
                    </div>

                    {loadingVehicles ? (
                      <div className="text-center py-8 text-muted-foreground">{t("booking.loadingVehicles")}</div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {vehicleTypes?.map((vt) => {
                          const isSelected = selectedVehicleId === vt.id;
                          const imgSrc = vehicleImages[vt.type];
                          return (
                            <div
                              key={vt.id}
                              data-testid={`vehicle-${vt.type}`}
                              onClick={() => form.setValue("vehicleTypeId", vt.id, { shouldValidate: true })}
                              className={`
                                cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition-all
                                ${isSelected ? 'border-primary bg-primary/5 shadow-md' : 'border-border hover:border-primary/50'}
                              `}
                            >
                              {imgSrc ? (
                                <img src={imgSrc} alt={tVehicleName(vt.type)} loading="eager" decoding="async" className="w-full h-32 sm:h-36 object-contain mix-blend-multiply dark:mix-blend-screen dark:invert" />
                              ) : (
                                <Truck className={`w-10 h-10 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                              )}
                              <span className="font-semibold text-sm text-center leading-tight">{tVehicleName(vt.type)}</span>
                              <span className="text-xs text-muted-foreground">{vt.maxWeight}kg {t("booking.maxWeight")}</span>
                              <span className="text-sm font-bold text-primary">{formatCurrency(vt.basePrice)}+</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {form.formState.errors.vehicleTypeId && (
                      <p className="text-destructive text-sm">{form.formState.errors.vehicleTypeId.message}</p>
                    )}
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-5 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      {t("booking.pickupDropoff")}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-start">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-green-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                            <CircleDot className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm text-foreground">{t("booking.pickup")}</h4>
                            <p className="text-xs text-muted-foreground">{t("booking.pickupSubtitle")}</p>
                          </div>
                        </div>

                        <FormField
                          control={form.control}
                          name="pickupAddress"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <LocationInput
                                  data-testid="input-pickup"
                                  value={field.value}
                                  autoDetect
                                  onChange={(address, lat, lng) => {
                                    field.onChange(address);
                                    if (lat !== undefined && lng !== undefined) {
                                      form.setValue("pickupLat", lat);
                                      form.setValue("pickupLng", lng);
                                    }
                                  }}
                                  placeholder={t("booking.pickupPlaceholder")}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <FormField
                            control={form.control}
                            name="pickupNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.number")} *</FormLabel>
                                <FormControl>
                                  <Input data-testid="input-pickup-number" placeholder={t("booking.numberPlaceholder")} {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="pickupComplement"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.complement")}</FormLabel>
                                <FormControl>
                                  <Input data-testid="input-pickup-complement" placeholder={t("booking.complementPlaceholder")} {...field} />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-center lg:pt-16">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                          <ArrowDown className="w-4 h-4 text-muted-foreground lg:hidden" />
                          <ArrowRight className="w-4 h-4 text-muted-foreground hidden lg:block" />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                            <Flag className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm text-foreground">{t("booking.dropoff")}</h4>
                            <p className="text-xs text-muted-foreground">{t("booking.dropoffSubtitle")}</p>
                          </div>
                        </div>

                        <FormField
                          control={form.control}
                          name="dropoffAddress"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <LocationInput
                                  data-testid="input-dropoff"
                                  value={field.value}
                                  onChange={(address, lat, lng) => {
                                    field.onChange(address);
                                    if (lat !== undefined && lng !== undefined) {
                                      form.setValue("dropoffLat", lat);
                                      form.setValue("dropoffLng", lng);
                                    }
                                  }}
                                  placeholder={t("booking.dropoffPlaceholder")}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <FormField
                            control={form.control}
                            name="dropoffNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.number")} *</FormLabel>
                                <FormControl>
                                  <Input data-testid="input-dropoff-number" placeholder={t("booking.numberPlaceholder")} {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="dropoffComplement"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.complement")}</FormLabel>
                                <FormControl>
                                  <Input data-testid="input-dropoff-complement" placeholder={t("booking.complementPlaceholder")} {...field} />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        type="button"
                        className="w-full flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                        onClick={() => setShowPickupContact(!showPickupContact)}
                        data-testid="toggle-pickup-contact"
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <User className="w-4 h-4 text-primary" />
                          {t("booking.pickupContactInfo")}
                        </div>
                        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showPickupContact ? "rotate-180" : ""}`} />
                      </button>
                      {showPickupContact && (
                        <div className="space-y-3 p-3 border border-border rounded-lg bg-muted/10 animate-in fade-in duration-200">
                          <p className="text-xs text-muted-foreground">{t("booking.pickupContactDesc")}</p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="pickupContactName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">{t("booking.pickupContactName")}</FormLabel>
                                  <FormControl>
                                    <Input data-testid="input-pickup-contact-name" placeholder={t("booking.pickupContactNamePlaceholder")} {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="pickupContactPhone"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">{t("booking.pickupContactPhone")}</FormLabel>
                                  <FormControl>
                                    <PhoneCountrySelector
                                      selectedCountry={pickupContactPhoneCountry}
                                      onCountryChange={setPickupContactPhoneCountry}
                                      phone={field.value || ""}
                                      onPhoneChange={field.onChange}
                                      data-testid="input-pickup-contact-phone"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="pickupContactEmail"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.pickupContactEmail")}</FormLabel>
                                <FormControl>
                                  <Input data-testid="input-pickup-contact-email" type="email" placeholder={t("booking.pickupContactEmailPlaceholder")} {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        className="w-full flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                        onClick={() => setShowReceiverContact(!showReceiverContact)}
                        data-testid="toggle-receiver-contact"
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <User className="w-4 h-4 text-primary" />
                          {t("booking.receiverInfo")}
                        </div>
                        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showReceiverContact ? "rotate-180" : ""}`} />
                      </button>
                      {showReceiverContact && (
                        <div className="space-y-3 p-3 border border-border rounded-lg bg-muted/10 animate-in fade-in duration-200">
                          <p className="text-xs text-muted-foreground">{t("booking.receiverInfoDesc")}</p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="receiverName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">{t("booking.receiverName")}</FormLabel>
                                  <FormControl>
                                    <Input data-testid="input-receiver-name" placeholder={t("booking.receiverNamePlaceholder")} {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="receiverPhone"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">{t("booking.receiverPhone")}</FormLabel>
                                  <FormControl>
                                    <PhoneCountrySelector
                                      selectedCountry={receiverPhoneCountry}
                                      onCountryChange={setReceiverPhoneCountry}
                                      phone={field.value || ""}
                                      onPhoneChange={field.onChange}
                                      data-testid="input-receiver-phone"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="receiverEmail"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">{t("booking.receiverEmail")}</FormLabel>
                                <FormControl>
                                  <Input
                                    data-testid="input-receiver-email"
                                    type="email"
                                    placeholder={t("booking.receiverEmailPlaceholder")}
                                    {...field}
                                    onChange={(e) => { field.onChange(e); if (receiverEmailError) setReceiverEmailError(""); }}
                                    onBlur={() => { field.onBlur(); if (field.value && !validateEmailValue(field.value)) setReceiverEmailError("E-mail inválido - deve conter @"); else setReceiverEmailError(""); }}
                                    className={receiverEmailError ? "border-destructive" : ""}
                                  />
                                </FormControl>
                                {receiverEmailError && (
                                  <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span>{receiverEmailError}</span>
                                  </div>
                                )}
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}
                    </div>

                    {directionsResult && googleMapsLoaded && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <Navigation className="w-4 h-4 text-primary" />
                          {t("booking.estimatedRoute")}
                        </div>
                        <div className="rounded-xl overflow-hidden border border-border" style={{ height: 220 }}>
                          <GoogleMap
                            mapContainerStyle={{ height: "100%", width: "100%" }}
                            center={pickupLat && pickupLng ? { lat: pickupLat, lng: pickupLng } : { lat: -23.55, lng: -46.63 }}
                            zoom={12}
                            options={{
                              streetViewControl: false,
                              mapTypeControl: false,
                              fullscreenControl: false,
                              zoomControl: false,
                              scrollwheel: false,
                            }}
                          >
                            <DirectionsRenderer
                              directions={directionsResult}
                              options={{
                                polylineOptions: {
                                  strokeColor: "hsl(174, 55%, 45%)",
                                  strokeWeight: 4,
                                  strokeOpacity: 0.8,
                                },
                                suppressMarkers: false,
                              }}
                            />
                          </GoogleMap>
                        </div>
                        <div className="flex gap-4 flex-wrap">
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Navigation className="w-3.5 h-3.5" />
                            <span className="font-medium text-foreground">{routeDistance} km</span>
                            <span>{t("booking.estimatedDistance")}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-medium text-foreground">
                              {routeDuration && routeDuration >= 60
                                ? `${Math.floor(routeDuration / 60)}${t("booking.hours")} ${routeDuration % 60}${t("booking.minutes")}`
                                : `${routeDuration} ${t("booking.minutes")}`}
                            </span>
                            <span>{t("booking.estimatedTime")}</span>
                          </div>
                        </div>
                        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mt-2" data-testid="text-traffic-disclaimer">
                          <p className="text-xs text-amber-800 dark:text-amber-200 font-medium mb-1">{t("booking.disclaimerTitle")}</p>
                          <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">{t("booking.disclaimerText")}</p>
                        </div>
                      </div>
                    )}

                    {isLoadingRoute && pickupLat && dropoffLat && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-3">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t("booking.postalCodeSearching")}
                      </div>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <Package className="w-5 h-5 text-primary" />
                      {t("booking.moveDetails")}
                    </div>

                    <div className="space-y-3">
                      <FormLabel className="text-sm font-semibold">{t("booking.when")}</FormLabel>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div
                          className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all ${
                            isImmediate
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/40"
                          }`}
                          onClick={() => {
                            form.setValue("isImmediate", true);
                            form.setValue("scheduledDate", "");
                          }}
                          data-testid="option-send-now"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isImmediate ? "border-primary" : "border-muted-foreground/40"
                            }`}>
                              {isImmediate && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-primary" />
                                <span className="font-semibold text-sm">{t("booking.sendNow")}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{t("booking.sendNowDesc")}</p>
                            </div>
                          </div>
                        </div>

                        <div
                          className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all ${
                            !isImmediate
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/40"
                          }`}
                          onClick={() => {
                            form.setValue("isImmediate", false);
                          }}
                          data-testid="option-schedule-later"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              !isImmediate ? "border-primary" : "border-muted-foreground/40"
                            }`}>
                              {!isImmediate && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4 text-primary" />
                                <span className="font-semibold text-sm">{t("booking.scheduleOther")}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{t("booking.scheduleOtherDesc")}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {!isImmediate && (
                        <FormField
                          control={form.control}
                          name="scheduledDate"
                          render={({ field }) => (
                            <FormItem className="mt-2">
                              <FormLabel>{t("booking.scheduleDateLabel")}</FormLabel>
                              <FormControl>
                                <DateInput
                                  data-testid="input-schedule"
                                  value={field.value || ""}
                                  onChange={field.onChange}
                                  includeTime
                                  minDate={new Date()}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>

                    <div className="border border-primary/20 rounded-xl overflow-hidden" data-testid="section-cargo-insurance">
                      <div
                        className={`flex items-center gap-3 p-4 cursor-pointer transition-colors ${wantsInsurance ? "bg-primary/10" : "bg-muted/30 hover:bg-muted/50"}`}
                        onClick={() => {
                          setWantsInsurance(!wantsInsurance);
                          if (wantsInsurance) setInvoiceValue(undefined);
                        }}
                      >
                        <Checkbox
                          data-testid="checkbox-insurance"
                          checked={wantsInsurance}
                          onClick={(e) => e.stopPropagation()}
                          onCheckedChange={(checked) => {
                            setWantsInsurance(!!checked);
                            if (!checked) setInvoiceValue(undefined);
                          }}
                        />
                        <ShieldCheck className={`w-5 h-5 ${wantsInsurance ? "text-primary" : "text-muted-foreground"}`} />
                        <div className="flex-1">
                          <Label className="!mt-0 cursor-pointer font-medium text-base">{t("booking.cargoInsurance")}</Label>
                          <p className="text-sm text-muted-foreground">{t("booking.cargoInsuranceDesc")}</p>
                        </div>
                      </div>
                      {wantsInsurance && (
                        <div className="p-4 space-y-3 border-t border-primary/20 bg-primary/5">
                          <div>
                            <Label className="text-sm font-medium">{t("booking.invoiceValue")}</Label>
                            <p className="text-xs text-muted-foreground mb-2">{t("booking.invoiceValueDesc")}</p>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground pointer-events-none">
                                {getCurrencySymbol(priceCurrency)}
                              </span>
                              <Input
                                data-testid="input-invoice-value"
                                type="number"
                                min={0}
                                placeholder="0.00"
                                value={invoiceValue ?? ""}
                                onChange={e => setInvoiceValue(e.target.value ? parseFloat(e.target.value) : undefined)}
                                className="h-12 pl-12"
                              />
                            </div>
                          </div>
                          {invoiceValue && invoiceValue > 0 && insurancePercentage > 0 && (
                            <div className="bg-background/80 rounded-lg p-3 space-y-1">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">{t("booking.insuranceRate")}</span>
                                <span className="font-medium">{insurancePercentage}%</span>
                              </div>
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">{t("booking.declaredValue")}</span>
                                <span className="font-medium">{formatCurrency(invoiceValue, priceCurrency)}</span>
                              </div>
                              <div className="flex items-center justify-between text-sm font-semibold">
                                <span>{t("booking.insuranceCost")}</span>
                                <span className="text-primary" data-testid="text-insurance-cost">
                                  {formatCurrency(insuranceCost, priceCurrency)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.whatMoving")}</FormLabel>
                          <FormControl>
                            <Textarea
                              data-testid="input-description"
                              placeholder={t("booking.descriptionPlaceholder")}
                              className="resize-none h-20"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <Camera className="w-4 h-4 text-primary" />
                        {t("booking.cargoPhoto")}
                      </div>
                      <p className="text-xs text-muted-foreground">{t("booking.cargoPhotoDesc")}</p>

                      <input
                        ref={cargoFileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        data-testid="input-cargo-photo-file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleCargoPhotoUpload(file);
                          e.target.value = "";
                        }}
                      />
                      <input
                        ref={cargoCameraRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        data-testid="input-cargo-photo-camera"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleCargoPhotoUpload(file);
                          e.target.value = "";
                        }}
                      />

                      {cargoPhotoUrl ? (
                        <div className="relative inline-block">
                          <img
                            src={cargoPhotoUrl}
                            alt="Cargo"
                            className="w-40 h-40 object-cover rounded-lg border border-border"
                            data-testid="img-cargo-photo"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute -top-2 -right-2 w-7 h-7"
                            onClick={() => setCargoPhotoUrl(null)}
                            data-testid="button-remove-cargo-photo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isUploadingPhoto}
                            onClick={() => cargoFileRef.current?.click()}
                            data-testid="button-upload-cargo-photo"
                          >
                            {isUploadingPhoto ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            ) : (
                              <ImagePlus className="w-4 h-4 mr-2" />
                            )}
                            {isUploadingPhoto ? t("booking.cargoPhotoUploading") : t("booking.cargoPhotoUpload")}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isUploadingPhoto}
                            onClick={() => cargoCameraRef.current?.click()}
                            data-testid="button-capture-cargo-photo"
                          >
                            <Camera className="w-4 h-4 mr-2" />
                            {t("booking.cargoPhotoCapture")}
                          </Button>
                        </div>
                      )}
                    </div>

                    <FormField
                      control={form.control}
                      name="itemCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.itemCountLabel")}</FormLabel>
                          <FormControl>
                            <Input
                              data-testid="input-item-count"
                              type="number"
                              min={1}
                              max={50}
                              className="h-12 w-24"
                              {...field}
                              onChange={e => field.onChange(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {(itemCount ?? 1) >= 1 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <Ruler className="w-4 h-4 text-primary" />
                        {t("booking.perItemDimensions")}
                        <span className="text-xs font-normal text-muted-foreground ml-1">({t("common.optional")})</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{t("booking.perItemDimensionsDesc")}</p>

                      <div className="space-y-4">
                        {cargoItems.map((item, idx) => (
                          <div key={idx} className="p-3 bg-muted/20 border border-border/50 rounded-lg space-y-2">
                            <div className="text-xs font-semibold text-primary uppercase tracking-wider">
                              {t("booking.itemNumber")} {idx + 1}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div>
                                <label className="text-xs text-muted-foreground font-medium">{t("booking.weightKg")}</label>
                                <Input
                                  data-testid={`input-cargo-weight-${idx}`}
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.weightKg ?? ""}
                                  onChange={e => updateCargoItem(idx, "weightKg", e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </div>
                              <div>
                                <label className="text-xs text-muted-foreground font-medium">{t("booking.lengthCm")}</label>
                                <Input
                                  data-testid={`input-cargo-length-${idx}`}
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.lengthCm ?? ""}
                                  onChange={e => updateCargoItem(idx, "lengthCm", e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </div>
                              <div>
                                <label className="text-xs text-muted-foreground font-medium">{t("booking.widthCm")}</label>
                                <Input
                                  data-testid={`input-cargo-width-${idx}`}
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.widthCm ?? ""}
                                  onChange={e => updateCargoItem(idx, "widthCm", e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </div>
                              <div>
                                <label className="text-xs text-muted-foreground font-medium">{t("booking.heightCm")}</label>
                                <Input
                                  data-testid={`input-cargo-height-${idx}`}
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={item.heightCm ?? ""}
                                  onChange={e => updateCargoItem(idx, "heightCm", e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {suggestedVehicleId && vehicleTypes && (() => {
                        const suggested = vehicleTypes.find(v => v.id === suggestedVehicleId);
                        if (!suggested) return null;
                        const SuggestedIcon = vehicleIcons[suggested.type] || Truck;
                        const isAlreadySelected = selectedVehicleId === suggestedVehicleId;
                        return (
                          <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-2" data-testid="vehicle-suggestion">
                            <div className="flex items-center gap-2 text-sm font-medium text-primary">
                              <Sparkles className="w-4 h-4" />
                              {t("booking.vehicleSuggestion")}
                            </div>
                            <p className="text-xs text-muted-foreground">{t("booking.vehicleSuggestionDesc")}</p>
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <SuggestedIcon className="w-5 h-5 text-primary" />
                                <span className="font-semibold text-sm">{tVehicleName(suggested.type)}</span>
                                <span className="text-xs text-muted-foreground">({suggested.maxWeight}kg, {suggested.maxVolume})</span>
                              </div>
                              {isAlreadySelected ? (
                                <span className="text-xs text-primary font-medium flex items-center gap-1">
                                  <Check className="w-3 h-3" />
                                  {t("booking.currentSelection")}
                                </span>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => form.setValue("vehicleTypeId", suggestedVehicleId, { shouldValidate: true })}
                                  data-testid="button-use-suggestion"
                                >
                                  {t("booking.useSuggestion")}
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {aggregatedCargo.hasAnyData && !suggestedVehicleId && vehicleTypes && vehicleTypes.length > 0 && (
                        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive" data-testid="text-cargo-too-large">
                          {t("booking.cargoTooLarge")}
                        </div>
                      )}
                    </div>
                    )}

                    <FormField
                      control={form.control}
                      name="requiresHelper"
                      render={({ field }) => (
                        <FormItem className="p-4 bg-muted/50 rounded-xl space-y-3">
                          <div className="flex items-center gap-3">
                            <FormControl>
                              <Checkbox
                                data-testid="checkbox-helper"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="flex-1">
                              <FormLabel className="!mt-0 cursor-pointer">{t("booking.needHelper")}</FormLabel>
                              <p className="text-sm text-muted-foreground">{t("booking.helperDesc")}</p>
                            </div>
                          </div>
                          {field.value && (
                            <div className="space-y-3 pt-2 border-t border-border/50">
                              <div className="flex items-center justify-between gap-4 flex-wrap">
                                <Label className="text-sm font-medium">{t("booking.howManyHelpers")}</Label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => {
                                      const current = form.getValues("helpersCount") || 1;
                                      if (current > 1) form.setValue("helpersCount", current - 1);
                                    }}
                                    disabled={(form.getValues("helpersCount") || 1) <= 1}
                                    data-testid="button-helper-minus"
                                  >
                                    <span className="text-lg font-bold">-</span>
                                  </Button>
                                  <span className="w-8 text-center text-lg font-semibold" data-testid="text-helpers-count">
                                    {helpersCount || 1}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => {
                                      const current = form.getValues("helpersCount") || 1;
                                      if (current < 10) form.setValue("helpersCount", current + 1);
                                    }}
                                    disabled={(form.getValues("helpersCount") || 1) >= 10}
                                    data-testid="button-helper-plus"
                                  >
                                    <span className="text-lg font-bold">+</span>
                                  </Button>
                                </div>
                              </div>
                              {helperFeeEach > 0 && (
                                <div className="bg-background/80 rounded-lg p-3 space-y-1">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{t("booking.perHelperCost")}</span>
                                    <span className="font-medium" data-testid="text-helper-unit-price">{formatCurrency(helperFeeEach, helperCurrency)}</span>
                                  </div>
                                  <div className="flex items-center justify-between text-sm font-semibold">
                                    <span>{t("booking.totalHelpersCost")}</span>
                                    <span className="text-primary" data-testid="text-helpers-total-cost">
                                      {formatCurrency(helperFeeEach * (helpersCount || 1), helperCurrency)}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </FormItem>
                      )}
                    />
                  </div>
                )}


                {/* Guest Step 3: Your Data with Password */}
                {step === GUEST_DATA_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    {showLoginInBooking ? (
                      <>
                        <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-6 rounded-2xl border border-primary/20">
                          <h3 className="text-lg font-bold mb-2" data-testid="text-login-title">{t("booking.loginToAccount")}</h3>
                          <p className="text-sm text-muted-foreground">
                            {t("booking.loginToAccountDesc")}
                          </p>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="booking-login-email">{t("login.email")}</Label>
                            <Input
                              id="booking-login-email"
                              type="email"
                              placeholder={t("guest.emailPlaceholder")}
                              value={loginEmail}
                              onChange={(e) => { setLoginEmail(e.target.value); if (loginEmailError) setLoginEmailError(""); }}
                              onBlur={() => { if (loginEmail && !validateEmailValue(loginEmail)) setLoginEmailError("E-mail inválido - deve conter @"); else setLoginEmailError(""); }}
                              data-testid="input-booking-login-email"
                              className={loginEmailError ? "border-destructive" : ""}
                            />
                            {loginEmailError && (
                              <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-3 h-3 shrink-0" />
                                <span>{loginEmailError}</span>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="booking-login-password">{t("login.password")}</Label>
                            <div className="relative">
                              <Input
                                id="booking-login-password"
                                type={showLoginPassword ? "text" : "password"}
                                placeholder={t("guest.passwordPlaceholder")}
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") handleBookingLogin(); }}
                                data-testid="input-booking-login-password"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-1 top-1/2 -translate-y-1/2"
                                onClick={() => setShowLoginPassword(!showLoginPassword)}
                                tabIndex={-1}
                              >
                                {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </Button>
                            </div>
                          </div>

                          <Button
                            type="button"
                            className="w-full"
                            onClick={handleBookingLogin}
                            disabled={isLoggingIn}
                            data-testid="button-booking-login"
                          >
                            {isLoggingIn ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <LogIn className="w-4 h-4 mr-2" />
                            )}
                            {t("booking.loginAndReview")}
                          </Button>
                        </div>

                        <div className="text-center pt-2 border-t">
                          <p className="text-sm text-muted-foreground">
                            {t("booking.noAccountYet")}{" "}
                            <button
                              type="button"
                              className="text-primary font-medium hover:underline"
                              onClick={() => setShowLoginInBooking(false)}
                              data-testid="button-switch-to-register"
                            >
                              {t("booking.createAccount")}
                            </button>
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                    <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4" data-testid="banner-already-have-account">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                          <LogIn className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{t("booking.alreadyHaveAccount")}</p>
                          <p className="text-xs text-muted-foreground">{t("booking.alreadyHaveAccountDesc")}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="default"
                        onClick={() => setShowLoginInBooking(true)}
                        className="flex-shrink-0 w-full sm:w-auto"
                        data-testid="button-switch-to-login-top"
                      >
                        <LogIn className="w-4 h-4 mr-2" />
                        {t("booking.doLogin")}
                      </Button>
                    </div>

                    <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-6 rounded-2xl border border-primary/20">
                      <h3 className="text-lg font-bold mb-2" data-testid="text-guest-data-title">{t("guest.createAccount")}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t("guest.createAccountDesc")}
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="guestFirstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("guest.firstName")}</FormLabel>
                            <FormControl>
                              <Input placeholder={t("guest.firstNamePlaceholder")} {...field} data-testid="input-guest-firstname" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="guestLastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("guest.lastName")}</FormLabel>
                            <FormControl>
                              <Input placeholder={t("guest.lastNamePlaceholder")} {...field} data-testid="input-guest-lastname" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="guestEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("guest.email")}</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder={t("guest.emailPlaceholder")}
                              {...field}
                              onChange={(e) => { field.onChange(e); if (guestEmailError) setGuestEmailError(""); }}
                              onBlur={() => { field.onBlur(); if (field.value && !validateEmailValue(field.value)) setGuestEmailError("E-mail inválido - deve conter @"); else setGuestEmailError(""); }}
                              data-testid="input-guest-email"
                              className={guestEmailError ? "border-destructive" : ""}
                            />
                          </FormControl>
                          {guestEmailError && (
                            <div className="flex items-center gap-1 text-xs text-destructive mt-1">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>{guestEmailError}</span>
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="guestPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {t("guest.phone")}
                          </FormLabel>
                          <FormControl>
                            <PhoneCountrySelector
                              selectedCountry={guestPhoneCountry}
                              onCountryChange={setGuestPhoneCountry}
                              phone={field.value || ""}
                              onPhoneChange={field.onChange}
                              data-testid="input-guest-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="guestWhatsapp"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel>{t("guest.whatsapp")}</FormLabel>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={guestWhatsappSameAsPhone}
                                onChange={(e) => {
                                  setGuestWhatsappSameAsPhone(e.target.checked);
                                  if (e.target.checked) {
                                    const phoneVal = form.getValues("guestPhone") || "";
                                    field.onChange(phoneVal);
                                    setGuestWhatsappCountry(guestPhoneCountry);
                                  }
                                }}
                                className="rounded border-border"
                                data-testid="checkbox-guest-whatsapp-same"
                              />
                              <span className="text-xs text-muted-foreground">{t("register.sameAsPhone")}</span>
                            </label>
                          </div>
                          <FormControl>
                            <PhoneCountrySelector
                              selectedCountry={guestWhatsappCountry}
                              onCountryChange={setGuestWhatsappCountry}
                              phone={field.value || ""}
                              onPhoneChange={field.onChange}
                              data-testid="input-guest-whatsapp"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <div className="border-t pt-4">
                      <div className="flex items-center gap-2 mb-4">
                        <Lock className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-sm">{t("guest.createPassword")}</span>
                      </div>

                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="guestPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("guest.password")}</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type={showPassword ? "text" : "password"}
                                    placeholder={t("guest.passwordPlaceholder")}
                                    {...field}
                                    data-testid="input-guest-password"
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-1 top-1/2 -translate-y-1/2"
                                    onClick={() => setShowPassword(!showPassword)}
                                    data-testid="button-toggle-password"
                                    tabIndex={-1}
                                  >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                  </Button>
                                </div>
                              </FormControl>
                              {field.value && (
                                <div className="space-y-1.5 pt-1" data-testid="guest-password-strength-indicator">
                                  {(() => {
                                    const { met } = checkPasswordStrength(field.value);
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
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="guestPasswordConfirm"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t("guest.confirmPassword")}</FormLabel>
                              <FormControl>
                                <Input
                                  type={showPassword ? "text" : "password"}
                                  placeholder={t("guest.confirmPasswordPlaceholder")}
                                  {...field}
                                  data-testid="input-guest-password-confirm"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <div className="p-4 bg-muted/50 rounded-lg border border-muted-foreground/20 text-sm">
                      <p className="text-muted-foreground">
                        {t("guest.dataSecure")}
                      </p>
                    </div>

                      </>
                    )}
                  </div>
                )}

                {/* Guest Step 4: Email Verification */}
                {step === GUEST_VERIFY_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex flex-col items-center gap-4 py-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Mail className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="text-xl font-bold text-center" data-testid="text-verify-title">{t("guest.verifyEmail")}</h3>
                      <p className="text-sm text-muted-foreground text-center max-w-md">
                        {t("guest.verifyEmailDesc")} <strong className="text-foreground">{registeredEmail}</strong>.
                        {t("guest.verifyEmailAction")}
                      </p>
                    </div>

                    {verificationCodeFromServer && (
                      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 text-center">
                        <p className="text-xs text-amber-600 dark:text-amber-400 mb-1">{t("guest.demoCode")}</p>
                        <p className="text-2xl font-mono font-bold text-amber-800 dark:text-amber-200 tracking-widest" data-testid="text-demo-code">
                          {verificationCodeFromServer}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-center">
                      <Input
                        type="text"
                        maxLength={6}
                        placeholder="000000"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="text-center text-2xl font-mono tracking-[0.5em] w-56 h-14"
                        data-testid="input-verification-code"
                      />
                    </div>

                    <Button
                      type="button"
                      className="w-full font-semibold"
                      disabled={verificationCode.length !== 6 || isVerifying || isCreatingBooking}
                      onClick={handleVerifyEmail}
                      data-testid="button-verify-email"
                    >
                      {isVerifying || isCreatingBooking ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          {isCreatingBooking ? t("guest.creatingBooking") : t("guest.verifying")}
                        </>
                      ) : (
                        t("guest.verifyAndContinue")
                      )}
                    </Button>

                    <div className="text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-sm"
                        onClick={handleResendCode}
                        disabled={resendCodeMutation.isPending}
                        data-testid="button-resend-code"
                      >
                        {resendCodeMutation.isPending ? t("guest.resending") : t("guest.resendCode")}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Logged user Step 3: Review */}
                {step === 3 && !isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="bg-primary/10 p-6 rounded-2xl border border-primary/20">
                      <div className="flex items-center gap-3 text-3xl font-bold text-primary mb-1">
                        {isCalculating ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                          formatCurrency(totalWithInsurance, priceCurrency)
                        )}
                      </div>
                      <p className="text-muted-foreground">{t("booking.estimatedTotal")}</p>
                      {insuranceCost > 0 && (
                        <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                          <p>{t("booking.serviceFee")}: {formatCurrency(estimatedPrice, priceCurrency)}</p>
                          <p>{t("booking.insuranceCost")}: {formatCurrency(insuranceCost, priceCurrency)}</p>
                        </div>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.vehicle")}</span>
                        <p className="font-medium">{selectedVehicle ? tVehicleName(selectedVehicle.type) : selectedVehicle?.name}</p>
                      </div>
                      <div className={`space-y-1 p-3 rounded-lg ${!isImmediate && !scheduledDateValue ? "bg-destructive/10 border border-destructive/30" : "bg-muted/30"}`}>
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.when")}</span>
                        {isImmediate ? (
                          <p className="font-medium">{t("booking.asap")}</p>
                        ) : scheduledDateValue ? (
                          <p className="font-medium">{scheduledDateValue}</p>
                        ) : (
                          <p className="font-medium text-destructive" data-testid="text-date-required">{t("booking.dateRequired")}</p>
                        )}
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.from")}</span>
                        <p className="font-medium text-sm" data-testid="text-review-pickup-full">
                          {form.getValues("pickupAddress")}, {form.getValues("pickupNumber")}{form.getValues("pickupComplement") ? ` - ${form.getValues("pickupComplement")}` : ""}
                        </p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.to")}</span>
                        <p className="font-medium text-sm" data-testid="text-review-dropoff-full">
                          {form.getValues("dropoffAddress")}, {form.getValues("dropoffNumber")}{form.getValues("dropoffComplement") ? ` - ${form.getValues("dropoffComplement")}` : ""}
                        </p>
                      </div>
                      {routeDistance && (
                        <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.estimatedDistance")}</span>
                          <p className="font-medium">{routeDistance} km</p>
                        </div>
                      )}
                      {routeDuration && (
                        <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.estimatedDuration")}</span>
                          <p className="font-medium">
                            {routeDuration >= 60
                              ? `${Math.floor(routeDuration / 60)}${t("booking.hours")} ${routeDuration % 60}${t("booking.minutes")}`
                              : `${routeDuration} ${t("booking.minutes")}`}
                          </p>
                        </div>
                      )}
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.items")}</span>
                        <p className="font-medium">{itemCount} {t("booking.item")}</p>
                      </div>
                      {form.getValues("description") && (
                        <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.whatMoving")}</span>
                          <p className="font-medium text-sm">{form.getValues("description")}</p>
                        </div>
                      )}
                      {aggregatedCargo.hasAnyData && (
                        <div className="space-y-2 p-3 bg-muted/30 rounded-lg sm:col-span-2">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.cargoDetails")}</span>
                          {cargoItems.map((item, idx) => {
                            const hasItemData = item.weightKg || item.lengthCm || item.widthCm || item.heightCm;
                            if (!hasItemData) return null;
                            return (
                              <div key={idx} className="text-sm">
                                <span className="font-medium text-xs text-primary">{t("booking.itemNumber")} {idx + 1}: </span>
                                <span className="flex flex-wrap gap-2">
                                  {item.weightKg ? <span>{item.weightKg} kg</span> : null}
                                  {item.lengthCm ? <span>{item.lengthCm} cm (C)</span> : null}
                                  {item.widthCm ? <span>{item.widthCm} cm (L)</span> : null}
                                  {item.heightCm ? <span>{item.heightCm} cm (A)</span> : null}
                                </span>
                              </div>
                            );
                          })}
                          {cargoItems.length > 1 && (
                            <div className="text-xs text-muted-foreground border-t pt-1 mt-1">
                              {t("booking.totalWeight")}: {aggregatedCargo.totalWeight} kg
                            </div>
                          )}
                        </div>
                      )}
                      {(form.getValues("pickupContactName") || form.getValues("pickupContactPhone") || form.getValues("pickupContactEmail")) && (
                        <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2" data-testid="review-pickup-contact-info">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.pickupContactInfo")}</span>
                          {form.getValues("pickupContactName") && (
                            <p className="font-medium text-sm" data-testid="text-review-pickup-contact-name">{form.getValues("pickupContactName")}</p>
                          )}
                          {form.getValues("pickupContactPhone") && (
                            <p className="text-xs text-muted-foreground" data-testid="text-review-pickup-contact-phone">{form.getValues("pickupContactPhone")}</p>
                          )}
                          {form.getValues("pickupContactEmail") && (
                            <p className="text-xs text-muted-foreground" data-testid="text-review-pickup-contact-email">{form.getValues("pickupContactEmail")}</p>
                          )}
                        </div>
                      )}
                      {(form.getValues("receiverName") || form.getValues("receiverPhone") || form.getValues("receiverEmail")) && (
                        <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2" data-testid="review-receiver-info">
                          <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.receiverInfo")}</span>
                          {form.getValues("receiverName") && (
                            <p className="font-medium text-sm" data-testid="text-review-receiver-name">{form.getValues("receiverName")}</p>
                          )}
                          {form.getValues("receiverPhone") && (
                            <p className="text-xs text-muted-foreground" data-testid="text-review-receiver-phone">{form.getValues("receiverPhone")}</p>
                          )}
                          {form.getValues("receiverEmail") && (
                            <p className="text-xs text-muted-foreground" data-testid="text-review-receiver-email">{form.getValues("receiverEmail")}</p>
                          )}
                        </div>
                      )}
                    </div>

                    {requiresHelper && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm space-y-1">
                        <p className="font-medium">{(helpersCount || 1)} {(helpersCount || 1) === 1 ? t("booking.helperSingular") : t("booking.helperPlural")} {t("booking.helperIncluded")}</p>
                        {helperFeeEach > 0 && (
                          <p className="text-xs opacity-80">{t("booking.totalHelpersCost")}: {formatCurrency(helperFeeEach * (helpersCount || 1), helperCurrency)}</p>
                        )}
                      </div>
                    )}

                    {cargoPhotoUrl && (
                      <div className="space-y-1">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.cargoPhoto")}</span>
                        <img src={cargoPhotoUrl} alt="Cargo" className="w-24 h-24 object-cover rounded-lg border border-border" />
                      </div>
                    )}
                  </div>
                )}

                {/* Logged user Step 4: Payment */}
                {step === LOGGED_PAYMENT_STEP && !isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    {paymentStep !== "success" && (
                      <>
                        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800 flex items-center gap-3">
                          <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-green-800 dark:text-green-200" data-testid="text-logged-booking-created">{t("guest.bookingCreated")}</p>
                            <p className="text-sm text-green-700 dark:text-green-300">{t("booking.orderNumber")}: {loggedOrderNumber}</p>
                          </div>
                        </div>

                        <div className="bg-primary/10 p-6 rounded-2xl border border-primary/20">
                          <div className="flex items-center gap-3 text-3xl font-bold text-primary mb-1">
                            {formatCurrency(totalWithInsurance, priceCurrency)}
                          </div>
                          <p className="text-muted-foreground">{t("booking.estimatedTotal")}</p>
                          {insuranceCost > 0 && (
                            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                              <p>{t("booking.serviceFee")}: {formatCurrency(estimatedPrice, priceCurrency)}</p>
                              <p>{t("booking.insuranceCost")}: {formatCurrency(insuranceCost, priceCurrency)}</p>
                            </div>
                          )}
                        </div>

                        <div className="border-t pt-6">
                          <div className="flex items-center gap-2 text-lg font-semibold mb-4">
                            <CreditCard className="w-5 h-5 text-primary" />
                            {t("payment.chooseMethod")}
                          </div>

                          {paymentStep === "select" && (
                            <>
                              <div className="grid gap-2">
                                {paymentMethods.map((method) => (
                                  <Card
                                    key={method.id}
                                    className={`cursor-pointer transition-all ${
                                      selectedPaymentMethod === method.id
                                        ? "ring-2 ring-primary"
                                        : "hover-elevate"
                                    }`}
                                    onClick={() => setSelectedPaymentMethod(method.id as any)}
                                    data-testid={`button-payment-method-${method.id}`}
                                  >
                                    <CardContent className="flex items-center gap-3 p-3">
                                      <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
                                        selectedPaymentMethod === method.id
                                          ? "bg-primary text-primary-foreground"
                                          : "bg-muted text-muted-foreground"
                                      }`}>
                                        <method.icon className="w-5 h-5" />
                                      </div>
                                      <div className="flex-1">
                                        <p className="font-medium text-foreground">{method.label}</p>
                                        <p className="text-xs text-muted-foreground">{method.description}</p>
                                      </div>
                                      {selectedPaymentMethod === method.id && (
                                        <CheckCircle2 className="w-5 h-5 text-primary" />
                                      )}
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>

                              <Button
                                type="button"
                                size="lg"
                                className="w-full mt-4 font-semibold"
                                disabled={!selectedPaymentMethod || loggedPayMutation.isPending}
                                onClick={handleLoggedPay}
                                data-testid="button-pay-now"
                              >
                                {loggedPayMutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("payment.processing")}
                                  </>
                                ) : (
                                  <>
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    {t("guest.payNow")} - {formatCurrency(totalWithInsurance, priceCurrency)}
                                  </>
                                )}
                              </Button>
                            </>
                          )}

                          {paymentStep === "processing" && (
                            <div className="space-y-4">
                              {selectedPaymentMethod === "pix" && pixCode ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    <QrCode className="w-5 h-5 text-primary" />
                                    <span className="font-medium text-foreground">Pix</span>
                                  </div>
                                  <div className="bg-muted/50 p-4 rounded-md">
                                    <p className="text-xs text-muted-foreground mb-2">{t("payment.pixCopyPaste")}</p>
                                    <div className="flex items-center gap-2">
                                      <code className="flex-1 text-xs break-all bg-background p-2 rounded border text-foreground">{pixCode}</code>
                                      <Button size="icon" variant="ghost" onClick={handleCopyPixCode} data-testid="button-copy-pix">
                                        <Copy className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ) : selectedPaymentMethod === "boleto" && boletoData ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-primary" />
                                    <span className="font-medium text-foreground">Boleto</span>
                                  </div>
                                  {boletoData.dueDate && (
                                    <p className="text-sm text-muted-foreground">{t("payment.boletoDueDate")}: {boletoData.dueDate}</p>
                                  )}
                                  {boletoData.digitableLine && (
                                    <div className="flex items-center gap-2">
                                      <code className="flex-1 text-xs break-all bg-background p-2 rounded border text-foreground">{boletoData.digitableLine}</code>
                                      <Button size="icon" variant="ghost" onClick={() => {
                                        navigator.clipboard.writeText(boletoData.digitableLine!);
                                        toast({ title: t("common.copied") });
                                      }} data-testid="button-copy-boleto-logged">
                                        <Copy className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="bg-muted/50 p-3 rounded-md text-center">
                                  <p className="text-sm text-muted-foreground">{t("payment.demoMode")}</p>
                                </div>
                              )}

                              <Button
                                type="button"
                                size="lg"
                                className="w-full font-semibold"
                                disabled={!paymentId || loggedConfirmMutation.isPending}
                                onClick={handleLoggedConfirmPayment}
                                data-testid="button-confirm-payment-logged"
                              >
                                {loggedConfirmMutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("payment.confirming")}
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-4 h-4 mr-2" />
                                    {t("payment.confirmPayment")}
                                  </>
                                )}
                              </Button>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {paymentStep === "success" && (
                      <div className="text-center space-y-4 py-4">
                        <div className="mx-auto w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
                          <CheckCircle2 className="w-10 h-10 text-green-600 dark:text-green-400" />
                        </div>
                        <h3 className="text-xl font-bold text-foreground" data-testid="text-payment-success">{t("payment.paymentConfirmed")}</h3>
                        <p className="text-muted-foreground">{t("payment.paymentConfirmedDesc")}</p>
                        {loggedOrderNumber && (
                          <p className="text-sm text-muted-foreground">{t("booking.orderNumber")}: <span className="font-mono font-bold">{loggedOrderNumber}</span></p>
                        )}
                        <Button
                          type="button"
                          size="lg"
                          onClick={() => setLocation("/dashboard")}
                          data-testid="button-go-to-shipments"
                        >
                          <LayoutDashboard className="w-4 h-4 mr-2" />
                          {t("nav.dashboard")}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Guest Step 5: Review (after verification and booking created) */}
                {step === GUEST_REVIEW_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    {paymentStep !== "success" && (
                      <>
                        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800 flex items-center gap-3">
                          <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-green-800 dark:text-green-200" data-testid="text-booking-created">{t("guest.bookingCreated")}</p>
                            <p className="text-sm text-green-700 dark:text-green-300">{t("guest.trackingCode")} {guestTrackingCode}</p>
                          </div>
                        </div>

                        <div className="bg-primary/10 p-6 rounded-2xl border border-primary/20">
                          <div className="flex items-center gap-3 text-3xl font-bold text-primary mb-1">
                            {formatCurrency(totalWithInsurance, priceCurrency)}
                          </div>
                          <p className="text-muted-foreground">{t("booking.estimatedTotal")}</p>
                          {insuranceCost > 0 && (
                            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                              <p>{t("booking.serviceFee")}: {formatCurrency(estimatedPrice, priceCurrency)}</p>
                              <p>{t("booking.insuranceCost")}: {formatCurrency(insuranceCost, priceCurrency)}</p>
                            </div>
                          )}
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.vehicle")}</span>
                            <p className="font-medium">{selectedVehicle ? tVehicleName(selectedVehicle.type) : selectedVehicle?.name}</p>
                          </div>
                          <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.when")}</span>
                            <p className="font-medium">{isImmediate ? t("booking.asap") : form.getValues("scheduledDate") || t("booking.notSet")}</p>
                          </div>
                          <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.from")}</span>
                            <p className="font-medium text-sm">
                              {form.getValues("pickupAddress")}, {form.getValues("pickupNumber")}{form.getValues("pickupComplement") ? ` - ${form.getValues("pickupComplement")}` : ""}
                            </p>
                          </div>
                          <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.to")}</span>
                            <p className="font-medium text-sm">
                              {form.getValues("dropoffAddress")}, {form.getValues("dropoffNumber")}{form.getValues("dropoffComplement") ? ` - ${form.getValues("dropoffComplement")}` : ""}
                            </p>
                          </div>
                          {routeDistance && (
                            <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.estimatedDistance")}</span>
                              <p className="font-medium">{routeDistance} km</p>
                            </div>
                          )}
                          {routeDuration && (
                            <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.estimatedDuration")}</span>
                              <p className="font-medium">
                                {routeDuration >= 60
                                  ? `${Math.floor(routeDuration / 60)}${t("booking.hours")} ${routeDuration % 60}${t("booking.minutes")}`
                                  : `${routeDuration} ${t("booking.minutes")}`}
                              </p>
                            </div>
                          )}
                          <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.items")}</span>
                            <p className="font-medium">{itemCount} {t("booking.item")}</p>
                          </div>
                          {form.getValues("description") && (
                            <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.whatMoving")}</span>
                              <p className="font-medium text-sm">{form.getValues("description")}</p>
                            </div>
                          )}
                          {aggregatedCargo.hasAnyData && (
                            <div className="space-y-2 p-3 bg-muted/30 rounded-lg sm:col-span-2">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.cargoDetails")}</span>
                              {cargoItems.map((item, idx) => {
                                const hasItemData = item.weightKg || item.lengthCm || item.widthCm || item.heightCm;
                                if (!hasItemData) return null;
                                return (
                                  <div key={idx} className="text-sm">
                                    <span className="font-medium text-xs text-primary">{t("booking.itemNumber")} {idx + 1}: </span>
                                    <span className="flex flex-wrap gap-2">
                                      {item.weightKg ? <span>{item.weightKg} kg</span> : null}
                                      {item.lengthCm ? <span>{item.lengthCm} cm (C)</span> : null}
                                      {item.widthCm ? <span>{item.widthCm} cm (L)</span> : null}
                                      {item.heightCm ? <span>{item.heightCm} cm (A)</span> : null}
                                    </span>
                                  </div>
                                );
                              })}
                              {cargoItems.length > 1 && (
                                <div className="text-xs text-muted-foreground border-t pt-1 mt-1">
                                  {t("booking.totalWeight")}: {aggregatedCargo.totalWeight} kg
                                </div>
                              )}
                            </div>
                          )}
                          {(form.getValues("pickupContactName") || form.getValues("pickupContactPhone") || form.getValues("pickupContactEmail")) && (
                            <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2" data-testid="review-guest-pickup-contact-info">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.pickupContactInfo")}</span>
                              {form.getValues("pickupContactName") && (
                                <p className="font-medium text-sm">{form.getValues("pickupContactName")}</p>
                              )}
                              {form.getValues("pickupContactPhone") && (
                                <p className="text-xs text-muted-foreground">{form.getValues("pickupContactPhone")}</p>
                              )}
                              {form.getValues("pickupContactEmail") && (
                                <p className="text-xs text-muted-foreground">{form.getValues("pickupContactEmail")}</p>
                              )}
                            </div>
                          )}
                          {(form.getValues("receiverName") || form.getValues("receiverPhone") || form.getValues("receiverEmail")) && (
                            <div className="space-y-1 p-3 bg-muted/30 rounded-lg sm:col-span-2" data-testid="review-guest-receiver-info">
                              <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.receiverInfo")}</span>
                              {form.getValues("receiverName") && (
                                <p className="font-medium text-sm">{form.getValues("receiverName")}</p>
                              )}
                              {form.getValues("receiverPhone") && (
                                <p className="text-xs text-muted-foreground">{form.getValues("receiverPhone")}</p>
                              )}
                              {form.getValues("receiverEmail") && (
                                <p className="text-xs text-muted-foreground">{form.getValues("receiverEmail")}</p>
                              )}
                            </div>
                          )}
                        </div>

                        {requiresHelper && (
                          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm space-y-1">
                            <p className="font-medium">{(helpersCount || 1)} {(helpersCount || 1) === 1 ? t("booking.helperSingular") : t("booking.helperPlural")} {t("booking.helperIncluded")}</p>
                            {helperFeeEach > 0 && (
                              <p className="text-xs opacity-80">{t("booking.totalHelpersCost")}: {formatCurrency(helperFeeEach * (helpersCount || 1), helperCurrency)}</p>
                            )}
                          </div>
                        )}

                        {cargoPhotoUrl && (
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.cargoPhoto")}</span>
                            <img src={cargoPhotoUrl} alt="Cargo" className="w-24 h-24 object-cover rounded-lg border border-border" />
                          </div>
                        )}

                        <div className="border-t pt-6">
                          <div className="flex items-center gap-2 text-lg font-semibold mb-4">
                            <CreditCard className="w-5 h-5 text-primary" />
                            {t("payment.chooseMethod")}
                          </div>

                          {paymentStep === "select" && (
                            <>
                              <div className="grid gap-2">
                                {paymentMethods.map((method) => (
                                  <Card
                                    key={method.id}
                                    className={`cursor-pointer transition-all ${
                                      selectedPaymentMethod === method.id
                                        ? "ring-2 ring-primary"
                                        : "hover-elevate"
                                    }`}
                                    onClick={() => setSelectedPaymentMethod(method.id)}
                                    data-testid={`button-payment-method-${method.id}`}
                                  >
                                    <CardContent className="flex items-center gap-3 p-3">
                                      <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
                                        selectedPaymentMethod === method.id
                                          ? "bg-primary text-primary-foreground"
                                          : "bg-muted text-muted-foreground"
                                      }`}>
                                        <method.icon className="w-5 h-5" />
                                      </div>
                                      <div className="flex-1">
                                        <p className="font-medium text-foreground">{method.label}</p>
                                        <p className="text-xs text-muted-foreground">{method.description}</p>
                                      </div>
                                      {selectedPaymentMethod === method.id && (
                                        <CheckCircle2 className="w-5 h-5 text-primary" />
                                      )}
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>

                              {selectedPaymentMethod === "card" && (
                                <div className="space-y-3 p-4 bg-muted/30 rounded-md border border-border mt-3">
                                  <div className="flex items-center gap-2 mb-1">
                                    <CreditCard className="w-4 h-4 text-primary" />
                                    <span className="text-sm font-medium text-foreground">{t("payment.cardDetails")}</span>
                                  </div>
                                  <div>
                                    <Label className="text-xs text-muted-foreground">{t("payment.cardNumber")}</Label>
                                    <Input
                                      type="text"
                                      placeholder="0000 0000 0000 0000"
                                      value={cardNumber}
                                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                      maxLength={19}
                                      data-testid="input-card-number"
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-xs text-muted-foreground">{t("payment.cardHolder")}</Label>
                                    <Input
                                      type="text"
                                      placeholder={t("payment.cardHolderPlaceholder")}
                                      value={cardName}
                                      onChange={(e) => setCardName(e.target.value.toUpperCase())}
                                      data-testid="input-card-name"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <Label className="text-xs text-muted-foreground">{t("payment.cardExpiry")}</Label>
                                      <Input
                                        type="text"
                                        placeholder="MM/YY"
                                        value={cardExpiry}
                                        onChange={(e) => setCardExpiry(formatCardExpiry(e.target.value))}
                                        maxLength={5}
                                        data-testid="input-card-expiry"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-xs text-muted-foreground">CVV</Label>
                                      <Input
                                        type="password"
                                        placeholder="***"
                                        value={cardCvv}
                                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                        maxLength={4}
                                        data-testid="input-card-cvv"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {selectedPaymentMethod === "boleto" && (
                                <div className="p-4 bg-muted/30 rounded-md border border-border text-center space-y-2 mt-3">
                                  <FileText className="w-8 h-8 text-primary mx-auto" />
                                  <p className="text-sm text-muted-foreground">
                                    {t("payment.boletoNote")}
                                  </p>
                                </div>
                              )}

                              <Button
                                type="button"
                                size="lg"
                                className="w-full font-semibold mt-4"
                                disabled={!selectedPaymentMethod || guestPayMutation.isPending}
                                onClick={handleGuestPay}
                                data-testid="button-submit-payment"
                              >
                                {guestPayMutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("payment.processingPayment")}
                                  </>
                                ) : (
                                  <>
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    {`${t("payment.payAmount")} ${formatCurrency(totalWithInsurance, priceCurrency)}`}
                                  </>
                                )}
                              </Button>
                            </>
                          )}

                          {paymentStep === "processing" && (
                            <div className="space-y-4">
                              {selectedPaymentMethod === "pix" && pixCode ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    <QrCode className="w-5 h-5 text-primary" />
                                    <span className="font-medium text-foreground">{t("payment.pixPayment")}</span>
                                  </div>
                                  <div className="bg-muted/50 p-3 rounded-md">
                                    <p className="text-xs text-muted-foreground mb-1">{t("payment.copyPixCode")}</p>
                                    <div className="flex items-center gap-2">
                                      <code className="text-xs break-all flex-1 text-foreground" data-testid="text-pix-code">
                                        {pixCode.substring(0, 60)}...
                                      </code>
                                      <Button size="icon" variant="ghost" onClick={handleCopyPix} data-testid="button-copy-pix">
                                        <Copy className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </div>
                                  <p className="text-xs text-muted-foreground text-center">
                                    {t("payment.demoPixConfirm")}
                                  </p>
                                </div>
                              ) : selectedPaymentMethod === "boleto" && boletoData ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-primary" />
                                    <span className="font-medium text-foreground">{t("payment.boletoPayment")}</span>
                                  </div>
                                  <div className="bg-muted/50 p-3 rounded-md space-y-2">
                                    {boletoData.dueDate && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">{t("payment.dueDate")}:</span>
                                        <span className="text-foreground font-medium">
                                          {formatDate(boletoData.dueDate + 'T12:00:00')}
                                        </span>
                                      </div>
                                    )}
                                    {boletoData.digitableLine && (
                                      <>
                                        <p className="text-xs text-muted-foreground">{t("payment.digitableLine")}:</p>
                                        <div className="flex items-center gap-2">
                                          <code className="text-xs break-all flex-1 text-foreground" data-testid="text-boleto-line">
                                            {boletoData.digitableLine}
                                          </code>
                                          <Button size="icon" variant="ghost" onClick={() => {
                                            navigator.clipboard.writeText(boletoData.digitableLine!);
                                            toast({ title: t("common.copied") });
                                          }} data-testid="button-copy-boleto">
                                            <Copy className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ) : selectedPaymentMethod === "card" || selectedPaymentMethod === "apple_pay" || selectedPaymentMethod === "google_pay" ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    {selectedPaymentMethod === "card" ? (
                                      <CreditCard className="w-5 h-5 text-primary" />
                                    ) : selectedPaymentMethod === "apple_pay" ? (
                                      <SiApplepay className="w-5 h-5 text-primary" />
                                    ) : (
                                      <SiGooglepay className="w-5 h-5 text-primary" />
                                    )}
                                    <span className="font-medium text-foreground">
                                      {selectedPaymentMethod === "card" ? t("payment.cardPayment") : selectedPaymentMethod === "apple_pay" ? "Apple Pay" : "Google Pay"}
                                    </span>
                                  </div>
                                  <div className="bg-muted/50 p-3 rounded-md text-center">
                                    <p className="text-sm text-muted-foreground">
                                      {t("payment.demoMode")}
                                    </p>
                                  </div>
                                </div>
                              ) : selectedPaymentMethod === "bank_transfer" || selectedPaymentMethod === "wire_transfer" ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2">
                                    {selectedPaymentMethod === "bank_transfer" ? (
                                      <Building2 className="w-5 h-5 text-primary" />
                                    ) : (
                                      <Globe className="w-5 h-5 text-primary" />
                                    )}
                                    <span className="font-medium text-foreground">
                                      {selectedPaymentMethod === "bank_transfer" ? t("payment.bankTransfer") : t("payment.wireTransfer")}
                                    </span>
                                  </div>
                                  <div className="bg-muted/50 p-3 rounded-md text-center">
                                    <p className="text-sm text-muted-foreground">
                                      {t("payment.demoMode")}
                                    </p>
                                  </div>
                                </div>
                              ) : null}

                              <Button
                                type="button"
                                size="lg"
                                className="w-full font-semibold"
                                disabled={!paymentId || guestConfirmMutation.isPending}
                                onClick={handleGuestConfirmPayment}
                                data-testid="button-confirm-payment"
                              >
                                {guestConfirmMutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("payment.confirming")}
                                  </>
                                ) : (
                                  t("payment.confirmPayment")
                                )}
                              </Button>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {paymentStep === "success" && (
                      <div className="flex flex-col items-center gap-3 py-6">
                        <CheckCircle2 className="w-16 h-16 text-green-500" />
                        <p className="text-lg font-semibold text-foreground" data-testid="text-payment-success">
                          {t("payment.paymentConfirmed")}
                        </p>
                        <p className="text-sm text-muted-foreground text-center">
                          {t("payment.paymentConfirmedDesc").replace("{amount}", formatCurrency(totalWithInsurance, priceCurrency))}
                        </p>
                        <p className="text-sm font-medium text-primary">
                          {t("payment.trackingCodeLabel")} {guestTrackingCode}
                        </p>
                        <div className="flex flex-col gap-2 w-full mt-4">
                          <Button
                            type="button"
                            onClick={() => setLocation("/dashboard")}
                            data-testid="button-go-to-dashboard"
                          >
                            <LayoutDashboard className="w-4 h-4 mr-2" />
                            {t("payment.manageShipments")}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLocation("/")}
                            data-testid="button-back-home-after-payment"
                          >
                            {t("payment.backToHome")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation buttons */}
                <div className="flex justify-between pt-4 border-t gap-4">
                  {/* Hide back button on payment success or verification/review/payment steps for guests */}
                  {!(isGuestFlow && step === GUEST_REVIEW_STEP && paymentStep === "success") && !(!isGuestFlow && step === LOGGED_PAYMENT_STEP && paymentStep === "success") && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault();
                        if (isGuestFlow && step >= GUEST_VERIFY_STEP) {
                          return;
                        }
                        if (step > 0) {
                          setStep(s => s - 1);
                        } else {
                          setLocation("/");
                        }
                      }}
                      disabled={(isGuestFlow && step >= GUEST_VERIFY_STEP)}
                      data-testid="button-step-back"
                    >
                      {step === LOGGED_REVIEW_STEP && !isGuestFlow ? t("booking.editBooking") : t("common.back")}
                    </Button>
                  )}

                  {isGuestFlow ? (
                    <>
                      {step < GUEST_DATA_STEP && (
                        <Button type="button" onClick={nextStep} data-testid="button-next">
                          {t("common.next")}
                        </Button>
                      )}
                      {step === GUEST_DATA_STEP && !showLoginInBooking && (
                        <Button
                          type="button"
                          onClick={nextStep}
                          disabled={isRegistering || registerMutation.isPending}
                          data-testid="button-next"
                        >
                          {isRegistering || registerMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              {t("guest.creatingAccount")}
                            </>
                          ) : (
                            t("guest.createAndContinue")
                          )}
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      {step < LOGGED_REVIEW_STEP && (
                        <Button type="button" onClick={nextStep} data-testid="button-next">
                          {t("common.next")}
                        </Button>
                      )}
                      {step === LOGGED_REVIEW_STEP && (
                        <Button
                          type="submit"
                          size="lg"
                          disabled={createMove.isPending || (!isImmediate && !scheduledDateValue)}
                          className="px-8"
                          data-testid="button-confirm"
                        >
                          {createMove.isPending ? t("booking.booking") : t("booking.confirmBooking")}
                        </Button>
                      )}
                    </>
                  )}
                </div>

              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={showSameAddressWarning} onOpenChange={setShowSameAddressWarning}>
        <AlertDialogContent data-testid="dialog-same-address-warning">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Endereços iguais
            </AlertDialogTitle>
            <AlertDialogDescription>
              O endereço de coleta e o endereço de entrega são iguais. Deseja continuar mesmo assim?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowSameAddressWarning(false)} data-testid="button-same-address-cancel">
              Não, alterar endereço
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowSameAddressWarning(false);
                proceedToNextStep();
              }}
              data-testid="button-same-address-continue"
            >
              Sim, continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showCargoWarning} onOpenChange={setShowCargoWarning}>
        <AlertDialogContent data-testid="dialog-cargo-warning">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              {t("booking.cargoExceedsVehicle")}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>{t("booking.cargoExceedsBlocked").replace("{vehicle}", selectedVehicle ? tVehicleName(selectedVehicle.type) : "")}</p>
              {cargoWarningDetails.length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {cargoWarningDetails.map((detail, i) => (
                    <li key={i}>{detail}</li>
                  ))}
                </ul>
              )}
              <p className="text-sm font-medium mt-2">{t("booking.cargoExceedsAction")}</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => { setShowCargoWarning(false); setPendingNextStep(false); }} data-testid="button-cargo-warning-back">
              {t("booking.adjustCargoOrVehicle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showHelperWarning} onOpenChange={setShowHelperWarning}>
        <AlertDialogContent data-testid="dialog-helper-warning">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              {t("booking.helpersExceedCapacity")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {(() => {
                const vehicle = vehicleTypes?.find(v => v.id === selectedVehicleId);
                const maxH = vehicle ? (vehicleMaxHelpers[vehicle.type] ?? 10) : 10;
                return t("booking.helpersExceedCapacityDesc")
                  .replace("{count}", String(helpersCount || 1))
                  .replace("{vehicle}", vehicle ? tVehicleName(vehicle.type) : "")
                  .replace("{max}", String(maxH));
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setShowHelperWarning(false); }} data-testid="button-helper-warning-back">
              {t("booking.warningGoBack")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowHelperWarning(false);
                proceedToNextStep();
              }}
              data-testid="button-helper-warning-continue"
            >
              {t("booking.warningContinue")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
