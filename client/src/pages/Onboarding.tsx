import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateProfile } from "@/hooks/use-profiles";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Truck } from "lucide-react";
import { tVehicleName, useTranslation } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { getUserCountryCode } from "@/lib/currency";

const onboardingSchema = (phoneMsg: string) => z.object({
  role: z.enum(["customer", "driver"]),
  phone: z.string().min(5, phoneMsg),
  bio: z.string().optional(),
  vehicleTypeId: z.number().optional(),
  licensePlate: z.string().optional(),
});

type OnboardingForm = z.infer<ReturnType<typeof onboardingSchema>>;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const createProfile = useCreateProfile();
  const { data: vehicleTypes, isLoading: loadingVehicles } = useVehicleTypes();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [phoneCountry, setPhoneCountry] = useState(getUserCountryCode() || "BR");
  const [whatsappCountry, setWhatsappCountry] = useState(getUserCountryCode() || "BR");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(false);
  const [whatsappValue, setWhatsappValue] = useState("");

  const schema = onboardingSchema(t("onboarding.validPhone"));

  const form = useForm<OnboardingForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: "customer",
      phone: "",
      bio: "",
      vehicleTypeId: undefined,
      licensePlate: "",
    },
  });

  const role = form.watch("role");

  const onSubmit = (data: OnboardingForm) => {
    const submitData: Record<string, any> = {
      role: data.role,
      phone: getFullPhoneNumber(data.phone, phoneCountry),
      whatsapp: whatsappSameAsPhone ? getFullPhoneNumber(data.phone, phoneCountry) : (whatsappValue ? getFullPhoneNumber(whatsappValue, whatsappCountry) : undefined),
    };
    if (data.bio) submitData.bio = data.bio;
    if (data.role === "driver") {
      if (data.vehicleTypeId) submitData.vehicleTypeId = data.vehicleTypeId;
      if (data.licensePlate) submitData.licensePlate = data.licensePlate;
    }

    createProfile.mutate(submitData as any, {
      onSuccess: () => {
        toast({
          title: t("onboarding.profileCreated"),
          description: t("onboarding.welcomeToMaav"),
        });
        if (data.role === "customer") setLocation("/dashboard");
        else setLocation("/driver");
      },
      onError: (error: any) => {
        toast({
          title: t("onboarding.couldNotCreate"),
          description: error?.message || t("onboarding.somethingWrong"),
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className="max-w-xl w-full border-border shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mx-auto mb-4">
            <User className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-display">{t("onboarding.completeProfile")}</CardTitle>
          <CardDescription>{t("onboarding.tellUs")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>{t("onboarding.iWantTo")}</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-4">
                        <div 
                          data-testid="role-customer"
                          className={`
                            cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition-all
                            ${field.value === 'customer' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                          `}
                          onClick={() => field.onChange('customer')}
                        >
                          <User className="w-8 h-8 text-primary" />
                          <span className="font-semibold">{t("onboarding.shipCargo")}</span>
                          <span className="text-xs text-muted-foreground text-center">{t("onboarding.needToMove")}</span>
                        </div>
                        <div 
                          data-testid="role-driver"
                          className={`
                            cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition-all
                            ${field.value === 'driver' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                          `}
                          onClick={() => field.onChange('driver')}
                        >
                          <Truck className="w-8 h-8 text-primary" />
                          <span className="font-semibold">{t("onboarding.driveEarn")}</span>
                          <span className="text-xs text-muted-foreground text-center">{t("onboarding.haveVehicle")}</span>
                        </div>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("onboarding.phoneNumber")}</FormLabel>
                    <FormControl>
                      <PhoneCountrySelector
                        selectedCountry={phoneCountry}
                        onCountryChange={setPhoneCountry}
                        phone={field.value || ""}
                        onPhoneChange={field.onChange}
                        data-testid="input-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">{t("register.whatsapp")}</label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whatsappSameAsPhone}
                      onChange={(e) => {
                        setWhatsappSameAsPhone(e.target.checked);
                        if (e.target.checked) {
                          setWhatsappValue(form.getValues("phone") || "");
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
                    phone={whatsappValue}
                    onPhoneChange={setWhatsappValue}
                    data-testid="input-whatsapp"
                  />
                )}
                {whatsappSameAsPhone && (
                  <p className="text-xs text-muted-foreground italic">
                    {form.getValues("phone") ? getFullPhoneNumber(form.getValues("phone") || "", phoneCountry) : "—"}
                  </p>
                )}
              </div>

              {role === "driver" && (
                <>
                  <FormField
                    control={form.control}
                    name="vehicleTypeId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("onboarding.vehicleType")}</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val, 10))} 
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-vehicle" className="h-11">
                              <SelectValue placeholder={t("onboarding.selectVehicle")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {loadingVehicles ? (
                              <SelectItem value="-1" disabled>{t("onboarding.loading")}</SelectItem>
                            ) : (
                              vehicleTypes?.map((vt) => (
                                <SelectItem key={vt.id} value={vt.id.toString()}>
                                  {tVehicleName(vt.type)} ({vt.maxWeight}kg max)
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="licensePlate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("onboarding.licensePlate")}</FormLabel>
                        <FormControl>
                          <Input data-testid="input-license" placeholder="ABC-1234" className="h-11" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("onboarding.aboutYou")}</FormLabel>
                        <FormControl>
                          <Textarea 
                            data-testid="input-bio"
                            placeholder={t("onboarding.tellCustomers")} 
                            className="resize-none h-20"
                            {...field} 
                            value={field.value || ""} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <Button 
                type="submit" 
                className="w-full h-12 text-lg font-semibold shadow-lg hover:shadow-xl transition-all"
                disabled={createProfile.isPending}
                data-testid="button-submit"
              >
                {createProfile.isPending ? t("onboarding.creatingProfile") : t("onboarding.getStarted")}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
