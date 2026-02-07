import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateMove } from "@/hooks/use-moves";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { LocationInput } from "@/components/LocationInput";
import { ArrowLeft, MapPin, Calendar as CalendarIcon, Package, Bike, Car, Truck, Check, Loader2, LogIn, CreditCard, QrCode, Banknote, Copy, CheckCircle2, Mail, Lock, Eye, EyeOff, LayoutDashboard } from "lucide-react";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useTranslation, tVehicleName, tVehicleDesc } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";

function createFormSchema(t: (key: any) => string) {
  return z.object({
    vehicleTypeId: z.number().min(1, t("booking.selectError")),
    pickupAddress: z.string().min(5, t("booking.pickup")),
    pickupDetails: z.string().optional(),
    pickupLat: z.number().optional(),
    pickupLng: z.number().optional(),
    dropoffAddress: z.string().min(5, t("booking.dropoff")),
    dropoffDetails: z.string().optional(),
    dropoffLat: z.number().optional(),
    dropoffLng: z.number().optional(),
    scheduledDate: z.string().optional(),
    isImmediate: z.boolean().default(true),
    description: z.string().optional(),
    itemCount: z.number().min(1).default(1),
    requiresHelper: z.boolean().default(false),
    distanceKm: z.number().optional(),
    guestFirstName: z.string().min(2, "Nome é obrigatório").optional().or(z.literal("")),
    guestLastName: z.string().min(2, "Sobrenome é obrigatório").optional().or(z.literal("")),
    guestEmail: z.string().email("Email inválido").optional().or(z.literal("")),
    guestPhone: z.string().min(8, "Telefone é obrigatório").optional().or(z.literal("")),
    guestWhatsapp: z.string().optional(),
    guestPassword: z.string().min(6, "Senha deve ter pelo menos 6 caracteres").optional().or(z.literal("")),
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

type PaymentMethod = "pix" | "card" | "cash";

const vehicleIcons: Record<string, any> = {
  motorcycle: Bike,
  sedan: Car,
  minivan: Truck,
  panelvan: Truck,
  light_truck: Truck,
  medium_truck: Truck,
  heavy_truck: Truck,
};

export default function BookMove() {
  const [step, setStep] = useState(0);
  const [, setLocation] = useLocation();
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  const createMove = useCreateMove();
  const { data: vehicleTypes, isLoading: loadingVehicles } = useVehicleTypes();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { toast } = useToast();

  const [startedAsGuest, setStartedAsGuest] = useState(!user);
  const isGuestFlow = startedAsGuest;

  const GUEST_STEPS = [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), "Seus Dados", "Verificação", t("booking.stepReview"), "Pagamento"];
  const LOGGED_STEPS = [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), t("booking.stepReview")];
  const STEPS = isGuestFlow ? GUEST_STEPS : LOGGED_STEPS;
  const lastStep = STEPS.length - 1;

  const GUEST_DATA_STEP = 3;
  const GUEST_VERIFY_STEP = 4;
  const GUEST_REVIEW_STEP = 5;
  const GUEST_PAYMENT_STEP = 6;

  const form = useForm<BookingForm>({
    resolver: zodResolver(createFormSchema(t)),
    defaultValues: {
      vehicleTypeId: 0,
      pickupAddress: "",
      pickupDetails: "",
      pickupLat: undefined,
      pickupLng: undefined,
      dropoffAddress: "",
      dropoffDetails: "",
      dropoffLat: undefined,
      dropoffLng: undefined,
      scheduledDate: "",
      isImmediate: true,
      description: "",
      itemCount: 1,
      requiresHelper: false,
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
  const itemCount = form.watch("itemCount");
  const isImmediate = form.watch("isImmediate");
  const [priceCurrency, setPriceCurrency] = useState("BRL");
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

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [paymentStep, setPaymentStep] = useState<"select" | "processing" | "success">("select");

  const calculatePriceMutation = useMutation({
    mutationFn: async (params: { vehicleTypeId: number; distanceKm: number; requiresHelper: boolean; scheduledDate?: string }) => {
      const res = await apiRequest("POST", "/api/moves/calculate-price", params);
      return res.json();
    },
    onSuccess: (data) => {
      setEstimatedPrice(data.price);
      setPriceCurrency(data.currency || "BRL");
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
      calculatePriceMutation.mutate({
        vehicleTypeId: selectedVehicleId,
        distanceKm,
        requiresHelper: requiresHelper || false,
        scheduledDate: scheduledDate || undefined,
      });
    }
  }, [selectedVehicleId, requiresHelper]);

  const guestBookingMutation = useMutation({
    mutationFn: async (bookingData: any) => {
      const res = await apiRequest("POST", "/api/moves/guest-booking", bookingData);
      return res.json();
    },
  });

  const guestPayMutation = useMutation({
    mutationFn: async ({ moveId, method, email }: { moveId: number; method: PaymentMethod; email: string }) => {
      const res = await apiRequest("POST", `/api/moves/${moveId}/guest-pay`, { method, email });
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
    mutationFn: async (data: { firstName: string; lastName: string; email: string; password: string; phone: string }) => {
      const res = await apiRequest("POST", "/api/auth/register", data);
      return res.json();
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async (data: { email: string; code: string }) => {
      const res = await apiRequest("POST", "/api/auth/verify-email", data);
      return res.json();
    },
  });

  const resendCodeMutation = useMutation({
    mutationFn: async (data: { email: string }) => {
      const res = await apiRequest("POST", "/api/auth/resend-code", data);
      return res.json();
    },
  });

  const handleRegister = async () => {
    const data = form.getValues();

    const errors: string[] = [];
    if (!data.guestFirstName || data.guestFirstName.length < 2) {
      errors.push("Nome é obrigatório");
      form.setError("guestFirstName", { message: "Nome é obrigatório (mínimo 2 caracteres)" });
    }
    if (!data.guestLastName || data.guestLastName.length < 2) {
      errors.push("Sobrenome é obrigatório");
      form.setError("guestLastName", { message: "Sobrenome é obrigatório (mínimo 2 caracteres)" });
    }
    if (!data.guestEmail || !data.guestEmail.includes('@')) {
      errors.push("Email válido é obrigatório");
      form.setError("guestEmail", { message: "Email válido é obrigatório" });
    }
    if (!data.guestPhone || data.guestPhone.length < 8) {
      errors.push("Telefone é obrigatório");
      form.setError("guestPhone", { message: "Telefone é obrigatório (mínimo 8 dígitos)" });
    }
    if (!data.guestPassword || data.guestPassword.length < 6) {
      errors.push("Senha é obrigatória");
      form.setError("guestPassword", { message: "Senha deve ter pelo menos 6 caracteres" });
    }
    if (data.guestPassword !== data.guestPasswordConfirm) {
      errors.push("Senhas não conferem");
      form.setError("guestPasswordConfirm", { message: "As senhas não conferem" });
    }

    if (errors.length > 0) return false;

    setIsRegistering(true);
    try {
      const result = await registerMutation.mutateAsync({
        firstName: data.guestFirstName!,
        lastName: data.guestLastName!,
        email: data.guestEmail!,
        password: data.guestPassword!,
        phone: data.guestPhone!,
      });

      setRegisteredEmail(data.guestEmail!);
      setVerificationCodeFromServer(result.verificationCode);
      setIsRegistering(false);
      return true;
    } catch (error: any) {
      setIsRegistering(false);
      toast({
        title: "Erro ao criar conta",
        description: error.message || "Tente novamente",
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
      });

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });

      toast({
        title: "Email verificado!",
        description: "Sua conta foi verificada. Criando sua reserva...",
      });

      await createBookingAfterVerification();

      setIsVerifying(false);
      setStep(GUEST_REVIEW_STEP);
    } catch (error: any) {
      setIsVerifying(false);
      toast({
        title: "Erro na verificação",
        description: error.message || "Código inválido. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleResendCode = async () => {
    if (!registeredEmail) return;
    try {
      const result = await resendCodeMutation.mutateAsync({ email: registeredEmail });
      setVerificationCodeFromServer(result.verificationCode);
      toast({ title: "Código reenviado", description: "Um novo código foi gerado." });
    } catch (error: any) {
      toast({ title: "Erro", description: error.message || "Não foi possível reenviar o código.", variant: "destructive" });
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
        phone: data.guestPhone,
        whatsapp: data.guestWhatsapp || data.guestPhone,
        vehicleTypeId: data.vehicleTypeId,
        pickupAddress: data.pickupAddress,
        pickupDetails: data.pickupDetails || null,
        pickupLat: data.pickupLat || null,
        pickupLng: data.pickupLng || null,
        dropoffAddress: data.dropoffAddress,
        dropoffDetails: data.dropoffDetails || null,
        dropoffLat: data.dropoffLat || null,
        dropoffLng: data.dropoffLng || null,
        scheduledDate: data.scheduledDate ? data.scheduledDate : null,
        isImmediate: finalIsImmediate,
        description: data.description || null,
        itemCount: data.itemCount,
        requiresHelper: data.requiresHelper,
        distanceKm: data.distanceKm || 10,
        price: estimatedPrice,
      });

      setGuestMoveId(result.moveId);
      setGuestTrackingCode(result.trackingCode);
      setIsCreatingBooking(false);
    } catch (error: any) {
      setIsCreatingBooking(false);
      toast({
        title: "Erro ao criar reserva",
        description: error.message || "Tente novamente",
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

          if (selectedPaymentMethod === "cash") {
            setPaymentStep("success");
            toast({ title: "Pagamento registrado", description: "Pagamento em dinheiro registrado com sucesso." });
            return;
          }

          if (selectedPaymentMethod === "pix" && data.pixCode) {
            setPixCode(data.pixCode);
            setPaymentStep("processing");
            return;
          }

          if (selectedPaymentMethod === "card") {
            setPaymentStep("processing");
            return;
          }
        },
        onError: (error: any) => {
          toast({
            title: "Erro no pagamento",
            description: error.message || "Não foi possível processar o pagamento.",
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
          toast({ title: "Pagamento confirmado", description: "Seu pagamento foi processado com sucesso!" });
        },
        onError: (error: any) => {
          toast({
            title: "Erro na confirmação",
            description: error.message || "Não foi possível confirmar o pagamento.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleCopyPix = () => {
    if (pixCode) {
      navigator.clipboard.writeText(pixCode);
      toast({ title: "Copiado", description: "Código Pix copiado." });
    }
  };

  const onSubmit = async (data: BookingForm) => {
    if (isGuestFlow) return;

    const finalIsImmediate = !data.scheduledDate || data.scheduledDate === "";

    if (!profile) {
      try {
        await apiRequest("POST", "/api/profiles", { role: "customer" });
        await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      } catch (e: any) {
        const msg = e?.message || "";
        if (!msg.includes("already exists")) {
          toast({ title: "Erro", description: msg || "Erro ao criar perfil", variant: "destructive" });
          return;
        }
      }
    }

    createMove.mutate({
      vehicleTypeId: data.vehicleTypeId,
      pickupAddress: data.pickupAddress,
      pickupDetails: data.pickupDetails || null,
      pickupLat: data.pickupLat || null,
      pickupLng: data.pickupLng || null,
      dropoffAddress: data.dropoffAddress,
      dropoffDetails: data.dropoffDetails || null,
      dropoffLat: data.dropoffLat || null,
      dropoffLng: data.dropoffLng || null,
      scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : null,
      isImmediate: finalIsImmediate,
      description: data.description || null,
      itemCount: data.itemCount,
      requiresHelper: data.requiresHelper,
      distanceKm: data.distanceKm || 10,
      price: estimatedPrice,
      customerId: 0,
    }, {
      onSuccess: () => {
        setLocation("/dashboard");
      },
      onError: (error: any) => {
        toast({ title: "Erro", description: error?.message || "Erro ao criar reserva", variant: "destructive" });
      },
    });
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
      isValid = await form.trigger(["pickupAddress", "dropoffAddress"]);
    }

    if (step === GUEST_DATA_STEP && isGuestFlow) {
      const registered = await handleRegister();
      if (!registered) return;
    }

    if (isValid) {
      setStep(s => s + 1);
    }
  };

  const selectedVehicle = vehicleTypes?.find(v => v.id === selectedVehicleId);

  const paymentMethods = [
    { id: "pix" as const, label: "Pix", description: "Transferência instantânea", icon: QrCode },
    { id: "card" as const, label: "Cartão de Crédito", description: "Visa, Mastercard", icon: CreditCard },
    { id: "cash" as const, label: "Dinheiro", description: "Pague ao motorista", icon: Banknote },
  ];

  return (
    <div className="min-h-screen bg-muted/20 py-8 pb-20">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" className="mb-2 pl-0 hover:bg-transparent hover:text-primary" onClick={() => setLocation("/")} data-testid="button-back-to-home">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("common.back")}
          </Button>
          <h1 className="text-2xl sm:text-3xl font-display font-bold" data-testid="text-page-title">{t("booking.title")}</h1>
        </div>

        <div className="flex justify-between mb-6 relative">
          <div className="absolute top-4 left-0 right-0 h-0.5 bg-border -z-10" />
          {STEPS.map((label, i) => (
            <div key={`${label}-${i}`} className="flex flex-col items-center gap-1 bg-background px-1">
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all
                  ${step >= i ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border-2 border-border"}
                `}
              >
                {step > i ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${step >= i ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
            </div>
          ))}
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
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {vehicleTypes?.map((vt) => {
                          const Icon = vehicleIcons[vt.type] || Truck;
                          const isSelected = selectedVehicleId === vt.id;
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
                              <Icon className={`w-8 h-8 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                              <span className="font-semibold text-sm text-center">{tVehicleName(vt.type)}</span>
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
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      {t("booking.pickupDropoff")}
                    </div>

                    <FormField
                      control={form.control}
                      name="pickupAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.pickup")}</FormLabel>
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

                    <FormField
                      control={form.control}
                      name="pickupDetails"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.pickupDetails")}</FormLabel>
                          <FormControl>
                            <Input data-testid="input-pickup-details" placeholder={t("booking.pickupDetailsPlaceholder")} {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dropoffAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.dropoff")}</FormLabel>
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

                    <FormField
                      control={form.control}
                      name="dropoffDetails"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("booking.dropoffDetails")}</FormLabel>
                          <FormControl>
                            <Input data-testid="input-dropoff-details" placeholder={t("booking.pickupDetailsPlaceholder")} {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <Package className="w-5 h-5 text-primary" />
                      {t("booking.moveDetails")}
                    </div>

                    <FormField
                      control={form.control}
                      name="isImmediate"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-3">
                          <FormControl>
                            <Checkbox
                              data-testid="checkbox-immediate"
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue("scheduledDate", "");
                                }
                              }}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 cursor-pointer">{t("booking.immediate")}</FormLabel>
                        </FormItem>
                      )}
                    />

                    {!isImmediate && (
                      <FormField
                        control={form.control}
                        name="scheduledDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t("booking.scheduleDateLabel")}</FormLabel>
                            <FormControl>
                              <Input data-testid="input-schedule" type="datetime-local" className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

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
                              className="h-12 w-24"
                              {...field}
                              onChange={e => field.onChange(parseInt(e.target.value) || 1)}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="requiresHelper"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl">
                          <FormControl>
                            <Checkbox
                              data-testid="checkbox-helper"
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div>
                            <FormLabel className="!mt-0 cursor-pointer">{t("booking.needHelper")}</FormLabel>
                            <p className="text-sm text-muted-foreground">{t("booking.helperDesc")}</p>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Guest Step 3: Your Data with Password */}
                {step === GUEST_DATA_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="bg-gradient-to-br from-primary/10 to-accent/10 p-6 rounded-2xl border border-primary/20">
                      <h3 className="text-lg font-bold mb-2" data-testid="text-guest-data-title">Crie sua Conta</h3>
                      <p className="text-sm text-muted-foreground">
                        Para finalizar sua reserva, crie uma conta com email e senha. Você receberá um código de verificação.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="guestFirstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nome *</FormLabel>
                            <FormControl>
                              <Input placeholder="Seu primeiro nome" {...field} data-testid="input-guest-firstname" />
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
                            <FormLabel>Sobrenome *</FormLabel>
                            <FormControl>
                              <Input placeholder="Seu sobrenome" {...field} data-testid="input-guest-lastname" />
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
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="seu.email@exemplo.com" {...field} data-testid="input-guest-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="guestPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telefone *</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+55 11 98765-4321" {...field} data-testid="input-guest-phone" />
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
                          <FormLabel>WhatsApp (opcional)</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+55 11 98765-4321" {...field} data-testid="input-guest-whatsapp" />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">Se diferente do telefone acima</p>
                        </FormItem>
                      )}
                    />

                    <div className="border-t pt-4">
                      <div className="flex items-center gap-2 mb-4">
                        <Lock className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-sm">Crie sua senha</span>
                      </div>

                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="guestPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Senha *</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Mínimo 6 caracteres"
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
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="guestPasswordConfirm"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Confirmar Senha *</FormLabel>
                              <FormControl>
                                <Input
                                  type={showPassword ? "text" : "password"}
                                  placeholder="Repita a senha"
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
                        Seus dados estão seguros conosco e serão usados apenas para confirmação e acompanhamento da sua reserva.
                      </p>
                    </div>
                  </div>
                )}

                {/* Guest Step 4: Email Verification */}
                {step === GUEST_VERIFY_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex flex-col items-center gap-4 py-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Mail className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="text-xl font-bold text-center" data-testid="text-verify-title">Verifique seu Email</h3>
                      <p className="text-sm text-muted-foreground text-center max-w-md">
                        Enviamos um código de verificação de 6 dígitos para <strong className="text-foreground">{registeredEmail}</strong>.
                        Digite o código abaixo para confirmar sua conta.
                      </p>
                    </div>

                    {verificationCodeFromServer && (
                      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 text-center">
                        <p className="text-xs text-amber-600 dark:text-amber-400 mb-1">Modo Demo - Código de verificação:</p>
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
                          {isCreatingBooking ? "Criando reserva..." : "Verificando..."}
                        </>
                      ) : (
                        "Verificar e Continuar"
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
                        {resendCodeMutation.isPending ? "Reenviando..." : "Não recebeu o código? Reenviar"}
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
                          formatCurrency(estimatedPrice, priceCurrency)
                        )}
                      </div>
                      <p className="text-muted-foreground">{t("booking.estimatedTotal")}</p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.vehicle")}</span>
                        <p className="font-medium">{selectedVehicle?.name}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.items")}</span>
                        <p className="font-medium">{itemCount} {t("booking.item")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.from")}</span>
                        <p className="font-medium text-sm">{form.getValues("pickupAddress")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.to")}</span>
                        <p className="font-medium text-sm">{form.getValues("dropoffAddress")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.when")}</span>
                        <p className="font-medium">{isImmediate ? t("booking.asap") : form.getValues("scheduledDate") || t("booking.notSet")}</p>
                      </div>
                    </div>

                    {requiresHelper && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm">
                        {t("booking.helperIncluded")}
                      </div>
                    )}
                  </div>
                )}

                {/* Guest Step 5: Review (after verification and booking created) */}
                {step === GUEST_REVIEW_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800 flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-green-800 dark:text-green-200" data-testid="text-booking-created">Reserva criada com sucesso!</p>
                        <p className="text-sm text-green-700 dark:text-green-300">Código: {guestTrackingCode}</p>
                      </div>
                    </div>

                    <div className="bg-primary/10 p-6 rounded-2xl border border-primary/20">
                      <div className="flex items-center gap-3 text-3xl font-bold text-primary mb-1">
                        {formatCurrency(estimatedPrice, priceCurrency)}
                      </div>
                      <p className="text-muted-foreground">{t("booking.estimatedTotal")}</p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.vehicle")}</span>
                        <p className="font-medium">{selectedVehicle?.name}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.items")}</span>
                        <p className="font-medium">{itemCount} {t("booking.item")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.from")}</span>
                        <p className="font-medium text-sm">{form.getValues("pickupAddress")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.to")}</span>
                        <p className="font-medium text-sm">{form.getValues("dropoffAddress")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">{t("booking.when")}</span>
                        <p className="font-medium">{isImmediate ? t("booking.asap") : form.getValues("scheduledDate") || t("booking.notSet")}</p>
                      </div>
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">Contato</span>
                        <p className="font-medium text-sm">{form.getValues("guestFirstName")} {form.getValues("guestLastName")}</p>
                        <p className="text-xs text-muted-foreground">{form.getValues("guestEmail")}</p>
                      </div>
                    </div>

                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm font-medium">
                      O pagamento é obrigatório para iniciar a coleta do seu pedido. Clique em "Pagar agora" para continuar.
                    </div>
                  </div>
                )}

                {/* Guest Step 6: Payment */}
                {step === GUEST_PAYMENT_STEP && isGuestFlow && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                      <CreditCard className="w-5 h-5 text-primary" />
                      Pagamento
                    </div>

                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md" data-testid="text-payment-amount">
                      <span className="text-sm text-muted-foreground">Valor Total</span>
                      <span className="text-xl font-bold text-foreground">{formatCurrency(estimatedPrice, priceCurrency)}</span>
                    </div>

                    {paymentStep === "select" && (
                      <>
                        <p className="text-sm text-muted-foreground">
                          Escolha a forma de pagamento para iniciar a coleta do seu pedido.
                        </p>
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

                        <Button
                          type="button"
                          className="w-full font-semibold"
                          disabled={!selectedPaymentMethod || guestPayMutation.isPending}
                          onClick={handleGuestPay}
                          data-testid="button-submit-payment"
                        >
                          {guestPayMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processando...
                            </>
                          ) : (
                            `Pagar ${formatCurrency(estimatedPrice, priceCurrency)}`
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
                              <span className="font-medium text-foreground">Pagamento via Pix</span>
                            </div>
                            <div className="bg-muted/50 p-3 rounded-md">
                              <p className="text-xs text-muted-foreground mb-1">Copie este código no seu app bancário:</p>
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
                              Modo Demo: Clique em confirmar para simular o pagamento
                            </p>
                          </div>
                        ) : selectedPaymentMethod === "card" ? (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <CreditCard className="w-5 h-5 text-primary" />
                              <span className="font-medium text-foreground">Pagamento com Cartão</span>
                            </div>
                            <div className="bg-muted/50 p-3 rounded-md text-center">
                              <p className="text-sm text-muted-foreground">
                                Modo Demo: Clique em confirmar para simular a cobrança
                              </p>
                            </div>
                          </div>
                        ) : null}

                        <Button
                          type="button"
                          className="w-full font-semibold"
                          disabled={!paymentId || guestConfirmMutation.isPending}
                          onClick={handleGuestConfirmPayment}
                          data-testid="button-confirm-payment"
                        >
                          {guestConfirmMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Confirmando...
                            </>
                          ) : (
                            "Confirmar Pagamento"
                          )}
                        </Button>
                      </div>
                    )}

                    {paymentStep === "success" && (
                      <div className="flex flex-col items-center gap-3 py-6">
                        <CheckCircle2 className="w-16 h-16 text-green-500" />
                        <p className="text-lg font-semibold text-foreground" data-testid="text-payment-success">
                          Pagamento Confirmado!
                        </p>
                        <p className="text-sm text-muted-foreground text-center">
                          Seu pagamento de {formatCurrency(estimatedPrice, priceCurrency)} foi confirmado.
                          A coleta do seu pedido será iniciada em breve.
                        </p>
                        <p className="text-sm font-medium text-primary">
                          Código de rastreamento: {guestTrackingCode}
                        </p>
                        <div className="flex flex-col gap-2 w-full mt-4">
                          <Button
                            type="button"
                            onClick={() => setLocation("/dashboard")}
                            data-testid="button-go-to-dashboard"
                          >
                            <LayoutDashboard className="w-4 h-4 mr-2" />
                            Gerenciar meus envios
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLocation("/")}
                            data-testid="button-back-home-after-payment"
                          >
                            Voltar para a página inicial
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation buttons */}
                <div className="flex justify-between pt-4 border-t gap-4">
                  {/* Hide back button on payment success or verification/review/payment steps for guests */}
                  {!(step === GUEST_PAYMENT_STEP && isGuestFlow && paymentStep === "success") && (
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
                      disabled={isGuestFlow && step >= GUEST_VERIFY_STEP}
                      data-testid="button-step-back"
                    >
                      {t("common.back")}
                    </Button>
                  )}

                  {/* For guest: show Next on steps 0-2 and data step; verification has its own button; review has pay button */}
                  {isGuestFlow ? (
                    <>
                      {step < GUEST_DATA_STEP && (
                        <Button type="button" onClick={nextStep} data-testid="button-next">
                          {t("common.next")}
                        </Button>
                      )}
                      {step === GUEST_DATA_STEP && (
                        <Button
                          type="button"
                          onClick={nextStep}
                          disabled={isRegistering || registerMutation.isPending}
                          data-testid="button-next"
                        >
                          {isRegistering || registerMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Criando conta...
                            </>
                          ) : (
                            "Criar Conta e Continuar"
                          )}
                        </Button>
                      )}
                      {step === GUEST_REVIEW_STEP && (
                        <Button type="button" onClick={() => setStep(GUEST_PAYMENT_STEP)} data-testid="button-next">
                          Pagar agora
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      {step < lastStep ? (
                        <Button type="button" onClick={nextStep} data-testid="button-next">
                          {t("common.next")}
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          size="lg"
                          disabled={createMove.isPending}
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
    </div>
  );
}
