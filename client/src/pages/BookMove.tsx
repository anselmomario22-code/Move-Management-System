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
import { ArrowLeft, MapPin, Calendar as CalendarIcon, Package, Bike, Car, Truck, Check, Loader2, LogIn } from "lucide-react";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { useTranslation, tVehicleName, tVehicleDesc } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";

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
    // Guest user data fields
    guestFirstName: z.string().min(2, "Nome é obrigatório").optional().or(z.literal("")),
    guestLastName: z.string().min(2, "Sobrenome é obrigatório").optional().or(z.literal("")),
    guestEmail: z.string().email("Email inválido").optional().or(z.literal("")),
    guestPhone: z.string().min(8, "Telefone é obrigatório").optional().or(z.literal("")),
    guestWhatsapp: z.string().optional(),
  }).refine(
    (data) => data.isImmediate || (data.scheduledDate && data.scheduledDate.length > 0),
    {
      message: t("booking.selectScheduleError"),
      path: ["scheduledDate"],
    }
  );
}

type BookingForm = z.infer<ReturnType<typeof createFormSchema>>;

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

  const isGuest = !user;
  const STEPS = isGuest
    ? [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), "Seus Dados", t("booking.stepReview")]
    : [t("booking.stepVehicle"), t("booking.stepLocations"), t("booking.stepDetails"), t("booking.stepReview")];
  const lastStep = STEPS.length - 1;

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
    },
  });

  const selectedVehicleId = form.watch("vehicleTypeId");
  const requiresHelper = form.watch("requiresHelper");
  const itemCount = form.watch("itemCount");
  const isImmediate = form.watch("isImmediate");
  const [priceCurrency, setPriceCurrency] = useState("BRL");
  const [isCalculating, setIsCalculating] = useState(false);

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

  const onSubmit = async (data: BookingForm) => {
    console.log("📝 onSubmit chamado!", { user: user ? "logado" : "guest", data });
    
    // VALIDAÇÃO EXTRA: Se for guest user, garantir que os dados estão preenchidos
    if (!user) {
      const errors: string[] = [];
      
      if (!data.guestFirstName || data.guestFirstName.length < 2) {
        errors.push("Nome é obrigatório (mínimo 2 caracteres)");
        form.setError("guestFirstName", { message: "Nome é obrigatório" });
      }
      if (!data.guestLastName || data.guestLastName.length < 2) {
        errors.push("Sobrenome é obrigatório (mínimo 2 caracteres)");
        form.setError("guestLastName", { message: "Sobrenome é obrigatório" });
      }
      if (!data.guestEmail || !data.guestEmail.includes('@')) {
        errors.push("Email válido é obrigatório");
        form.setError("guestEmail", { message: "Email válido é obrigatório" });
      }
      if (!data.guestPhone || data.guestPhone.length < 8) {
        errors.push("Telefone é obrigatório (mínimo 8 dígitos)");
        form.setError("guestPhone", { message: "Telefone é obrigatório" });
      }
      
      if (errors.length > 0) {
        console.error("❌ Erros de validação guest:", errors);
        alert("⚠️ Por favor, preencha todos os campos obrigatórios:\n\n" + errors.join("\n"));
        // Voltar para o passo 3 (dados do cliente)
        setStep(3);
        return;
      }
      
      console.log("✅ Validação guest OK! Criando reserva...");
    }
    
    const finalIsImmediate = !data.scheduledDate || data.scheduledDate === "";
    
    // Guest user booking
    if (!user) {
      guestBookingMutation.mutate({
        // Guest info
        firstName: data.guestFirstName,
        lastName: data.guestLastName,
        email: data.guestEmail,
        phone: data.guestPhone,
        whatsapp: data.guestWhatsapp || data.guestPhone, // Usa telefone se WhatsApp não fornecido
        // Booking info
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
      }, {
        onSuccess: (result) => {
          console.log("✅ Reserva criada com sucesso!", result);
          alert(`✅ Reserva confirmada!\n\nCódigo de rastreamento: ${result.trackingCode}\n\nEnviamos os detalhes para ${data.guestEmail}`);
          setLocation("/");
        },
        onError: (error: any) => {
          console.error("❌ Erro ao criar reserva:", error);
          alert(`❌ Erro ao criar reserva: ${error.message || "Tente novamente"}`);
        }
      });
      return;
    }

    // Logged user: auto-create profile if missing
    if (!profile) {
      try {
        await apiRequest("POST", "/api/profiles", { role: "customer" });
        await queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      } catch (e: any) {
        const msg = e?.message || "";
        if (msg.includes("already exists")) {
          // Profile exists, continue
        } else {
          alert(msg || t("booking.errorCreatingProfile"));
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
        alert(error?.message || t("booking.errorBooking"));
      },
    });
  };

  const nextStep = async () => {
    console.log("NextStep chamado! Step atual:", step, "User:", user ? "logado" : "guest");
    let isValid = true;
    
    if (step === 0) {
      console.log("Validando step 0 - vehicleTypeId:", selectedVehicleId);
      isValid = selectedVehicleId > 0;
      if (!isValid) {
        console.log("❌ Validação falhou - nenhum veículo selecionado");
        form.setError("vehicleTypeId", { message: t("booking.selectError") });
      }
    }
    if (step === 1) {
      console.log("Validando step 1 - endereços");
      isValid = await form.trigger(["pickupAddress", "dropoffAddress"]);
      console.log("Resultado validação endereços:", isValid);
    }
    // Validar dados do cliente para guest users (passo 3)
    if (step === 3 && isGuest) {
      console.log("Validando step 3 - dados do cliente (guest)");
      isValid = await form.trigger(["guestFirstName", "guestLastName", "guestEmail", "guestPhone"]);
      console.log("Resultado validação dados cliente:", isValid);
    }
    
    if (isValid) {
      console.log("✅ Validação OK! Avançando para próximo step");
      setStep(s => s + 1);
    } else {
      console.log("❌ Validação falhou - permanecendo no step", step);
    }
  };

  const selectedVehicle = vehicleTypes?.find(v => v.id === selectedVehicleId);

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
            <div key={label} className="flex flex-col items-center gap-1 bg-background px-1">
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

                {step === 3 && isGuest && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="bg-gradient-to-br from-primary/10 to-accent/10 p-6 rounded-2xl border border-primary/20">
                      <h3 className="text-lg font-bold mb-2">📋 Seus Dados</h3>
                      <p className="text-sm text-muted-foreground">
                        Para finalizar, precisamos de algumas informações suas. Isso garante segurança na transação e permite que entremos em contato se necessário.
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
                              <Input 
                                placeholder="Seu primeiro nome" 
                                {...field} 
                                data-testid="input-guest-firstname"
                              />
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
                              <Input 
                                placeholder="Seu sobrenome" 
                                {...field}
                                data-testid="input-guest-lastname"
                              />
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
                            <Input 
                              type="email"
                              placeholder="seu.email@exemplo.com" 
                              {...field}
                              data-testid="input-guest-email"
                            />
                          </FormControl>
                          <FormMessage />
                          <p className="text-xs text-muted-foreground">
                            Enviaremos os detalhes da sua reserva para este email
                          </p>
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
                            <Input 
                              type="tel"
                              placeholder="+55 11 98765-4321" 
                              {...field}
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
                          <FormLabel>WhatsApp (opcional)</FormLabel>
                          <FormControl>
                            <Input 
                              type="tel"
                              placeholder="+55 11 98765-4321" 
                              {...field}
                              data-testid="input-guest-whatsapp"
                            />
                          </FormControl>
                          <FormMessage />
                          <p className="text-xs text-muted-foreground">
                            Se diferente do telefone acima
                          </p>
                        </FormItem>
                      )}
                    />

                    <div className="p-4 bg-muted/50 rounded-lg border border-muted-foreground/20 text-sm">
                      <p className="text-muted-foreground">
                        🔒 Seus dados estão seguros conosco e serão usados apenas para:
                      </p>
                      <ul className="mt-2 space-y-1 text-muted-foreground list-disc list-inside">
                        <li>Confirmação e acompanhamento da sua reserva</li>
                        <li>Contato em caso de necessidade</li>
                        <li>Ofertas e promoções futuras (você pode cancelar a qualquer momento)</li>
                      </ul>
                    </div>
                  </div>
                )}

                {step === 3 && !isGuest && (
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

                {step === 4 && isGuest && (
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
                      <div className="space-y-1 p-3 bg-muted/30 rounded-lg">
                        <span className="text-xs text-muted-foreground uppercase font-bold">Contato</span>
                        <p className="font-medium text-sm">{form.getValues("guestFirstName")} {form.getValues("guestLastName")}</p>
                        <p className="text-xs text-muted-foreground">{form.getValues("guestEmail")}</p>
                      </div>
                    </div>

                    {requiresHelper && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm">
                        {t("booking.helperIncluded")}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between pt-4 border-t gap-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={(e) => { e.preventDefault(); if (step > 0) { setStep(s => s - 1); } else { setLocation("/"); } }}
                    data-testid="button-step-back"
                  >
                    {t("common.back")}
                  </Button>
                  
                  {step < lastStep ? (
                    <Button type="button" onClick={nextStep} data-testid="button-next">
                      {t("common.next")}
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      size="lg" 
                      disabled={createMove.isPending || guestBookingMutation.isPending} 
                      className="px-8"
                      data-testid="button-confirm"
                    >
                      {(createMove.isPending || guestBookingMutation.isPending) ? t("booking.booking") : t("booking.confirmBooking")}
                    </Button>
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
