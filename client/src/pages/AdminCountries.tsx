import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Globe,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type { CountryWithCities, City } from "@shared/schema";

const COUNTRY_DATA = [
  { code: "BR", name: "Brasil", currency: "BRL", timezone: "America/Sao_Paulo", language: "pt-BR" },
  { code: "US", name: "Estados Unidos", currency: "USD", timezone: "America/New_York", language: "en" },
  { code: "AE", name: "Emirados Árabes Unidos", currency: "AED", timezone: "Asia/Dubai", language: "ar" },
  { code: "PT", name: "Portugal", currency: "EUR", timezone: "Europe/Lisbon", language: "pt-BR" },
  { code: "ES", name: "Espanha", currency: "EUR", timezone: "Europe/Madrid", language: "es" },
  { code: "FR", name: "França", currency: "EUR", timezone: "Europe/Paris", language: "fr" },
  { code: "DE", name: "Alemanha", currency: "EUR", timezone: "Europe/Berlin", language: "de" },
  { code: "GB", name: "Reino Unido", currency: "GBP", timezone: "Europe/London", language: "en" },
  { code: "AR", name: "Argentina", currency: "ARS", timezone: "America/Argentina/Buenos_Aires", language: "es" },
  { code: "CL", name: "Chile", currency: "CLP", timezone: "America/Santiago", language: "es" },
  { code: "CO", name: "Colômbia", currency: "COP", timezone: "America/Bogota", language: "es" },
  { code: "MX", name: "México", currency: "MXN", timezone: "America/Mexico_City", language: "es" },
  { code: "JP", name: "Japão", currency: "JPY", timezone: "Asia/Tokyo", language: "ja" },
  { code: "CN", name: "China", currency: "CNY", timezone: "Asia/Shanghai", language: "zh" },
  { code: "IN", name: "Índia", currency: "INR", timezone: "Asia/Kolkata", language: "en" },
  { code: "SA", name: "Arábia Saudita", currency: "SAR", timezone: "Asia/Riyadh", language: "ar" },
  { code: "CA", name: "Canadá", currency: "CAD", timezone: "America/Toronto", language: "en" },
  { code: "AU", name: "Austrália", currency: "AUD", timezone: "Australia/Sydney", language: "en" },
  { code: "IT", name: "Itália", currency: "EUR", timezone: "Europe/Rome", language: "it" },
  { code: "PY", name: "Paraguai", currency: "PYG", timezone: "America/Asuncion", language: "es" },
  { code: "UY", name: "Uruguai", currency: "UYU", timezone: "America/Montevideo", language: "es" },
  { code: "PE", name: "Peru", currency: "PEN", timezone: "America/Lima", language: "es" },
  { code: "BO", name: "Bolívia", currency: "BOB", timezone: "America/La_Paz", language: "es" },
  { code: "EC", name: "Equador", currency: "USD", timezone: "America/Guayaquil", language: "es" },
  { code: "VE", name: "Venezuela", currency: "VES", timezone: "America/Caracas", language: "es" },
];

const TIMEZONE_OPTIONS = [
  "America/Sao_Paulo", "America/New_York", "America/Chicago", "America/Denver",
  "America/Los_Angeles", "America/Argentina/Buenos_Aires", "America/Santiago",
  "America/Bogota", "America/Mexico_City", "America/Toronto", "America/Asuncion",
  "America/Montevideo", "America/Lima", "America/La_Paz", "America/Guayaquil",
  "America/Caracas", "Europe/London", "Europe/Lisbon", "Europe/Paris",
  "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "Asia/Dubai", "Asia/Riyadh",
  "Asia/Tokyo", "Asia/Shanghai", "Asia/Kolkata", "Australia/Sydney",
];

const LANGUAGE_OPTIONS = [
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية (Arabic)" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "it", label: "Italiano" },
  { value: "ja", label: "日本語" },
  { value: "zh", label: "中文" },
];

interface CountryFormValues {
  code: string;
  name: string;
  currency: string;
  timezone: string;
  defaultLanguage: string;
  isEnabled: boolean;
  paymentProviders: string;
}

interface CityFormValues {
  name: string;
  state: string;
  isEnabled: boolean;
}

const defaultCountryValues: CountryFormValues = {
  code: "",
  name: "",
  currency: "",
  timezone: "",
  defaultLanguage: "en",
  isEnabled: true,
  paymentProviders: "",
};

const defaultCityValues: CityFormValues = {
  name: "",
  state: "",
  isEnabled: true,
};

export default function AdminCountries() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [countryDialogOpen, setCountryDialogOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState<CountryWithCities | null>(null);
  const [cityDialogOpen, setCityDialogOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [cityCountryId, setCityCountryId] = useState<number | null>(null);
  const [expandedCountries, setExpandedCountries] = useState<Set<number>>(new Set());
  const [deleteCountryId, setDeleteCountryId] = useState<number | null>(null);
  const [deleteCountryName, setDeleteCountryName] = useState("");

  const { data: countries, isLoading } = useQuery<CountryWithCities[]>({
    queryKey: ["/api/admin/countries"],
  });

  const countryForm = useForm<CountryFormValues>({
    defaultValues: defaultCountryValues,
  });

  const cityForm = useForm<CityFormValues>({
    defaultValues: defaultCityValues,
  });

  const createCountryMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/countries", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: t("admin.countryCreated") });
      closeCountryDialog();
    },
    onError: (error: Error) => {
      toast({ title: t("admin.createCountryFailed"), description: error.message, variant: "destructive" });
    },
  });

  const updateCountryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
      const res = await apiRequest("PATCH", `/api/admin/countries/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: t("admin.countryUpdated") });
      closeCountryDialog();
    },
    onError: (error: Error) => {
      toast({ title: t("admin.updateCountryFailed"), description: error.message, variant: "destructive" });
    },
  });

  const deleteCountryMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/countries/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: t("admin.countryDeleted") });
      setDeleteCountryId(null);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.deleteCountryFailed"), description: error.message, variant: "destructive" });
    },
  });

  const createCityMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/cities", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: t("admin.cityCreated") });
      closeCityDialog();
    },
    onError: (error: Error) => {
      toast({ title: t("admin.createCityFailed"), description: error.message, variant: "destructive" });
    },
  });

  const updateCityMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
      const res = await apiRequest("PATCH", `/api/admin/cities/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: t("admin.cityUpdated") });
      closeCityDialog();
    },
    onError: (error: Error) => {
      toast({ title: t("admin.updateCityFailed"), description: error.message, variant: "destructive" });
    },
  });

  function closeCountryDialog() {
    setCountryDialogOpen(false);
    setEditingCountry(null);
    countryForm.reset(defaultCountryValues);
  }

  function closeCityDialog() {
    setCityDialogOpen(false);
    setEditingCity(null);
    setCityCountryId(null);
    cityForm.reset(defaultCityValues);
  }

  function openCreateCountry() {
    setEditingCountry(null);
    countryForm.reset(defaultCountryValues);
    setCountryDialogOpen(true);
  }

  function openEditCountry(country: CountryWithCities) {
    setEditingCountry(country);
    countryForm.reset({
      code: country.code,
      name: country.name,
      currency: country.currency,
      timezone: country.timezone,
      defaultLanguage: country.defaultLanguage || "en",
      isEnabled: country.isEnabled ?? true,
      paymentProviders: (country.paymentProviders || []).join(", "),
    });
    setCountryDialogOpen(true);
  }

  function openCreateCity(countryId: number) {
    setEditingCity(null);
    setCityCountryId(countryId);
    cityForm.reset(defaultCityValues);
    setCityDialogOpen(true);
  }

  function openEditCity(city: City) {
    setEditingCity(city);
    setCityCountryId(city.countryId);
    cityForm.reset({
      name: city.name,
      state: city.state || "",
      isEnabled: city.isEnabled ?? true,
    });
    setCityDialogOpen(true);
  }

  function toggleCountryExpanded(countryId: number) {
    setExpandedCountries((prev) => {
      const next = new Set(prev);
      if (next.has(countryId)) {
        next.delete(countryId);
      } else {
        next.add(countryId);
      }
      return next;
    });
  }

  function handleCountrySelect(selectedName: string) {
    const countryData = COUNTRY_DATA.find(c => c.name === selectedName);
    if (countryData) {
      countryForm.setValue("name", countryData.name);
      countryForm.setValue("code", countryData.code);
      countryForm.setValue("currency", countryData.currency);
      countryForm.setValue("timezone", countryData.timezone);
      countryForm.setValue("defaultLanguage", countryData.language);
    }
  }

  function onCountrySubmit(values: CountryFormValues) {
    const providers = values.paymentProviders
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const payload = {
      code: values.code,
      name: values.name,
      currency: values.currency,
      timezone: values.timezone,
      defaultLanguage: values.defaultLanguage,
      isEnabled: values.isEnabled,
      paymentProviders: providers,
    };

    if (editingCountry) {
      updateCountryMutation.mutate({ id: editingCountry.id, data: payload });
    } else {
      createCountryMutation.mutate(payload);
    }
  }

  function onCitySubmit(values: CityFormValues) {
    const payload: Record<string, unknown> = {
      name: values.name,
      state: values.state || null,
      isEnabled: values.isEnabled,
    };

    if (editingCity) {
      updateCityMutation.mutate({ id: editingCity.id, data: payload });
    } else {
      payload.countryId = cityCountryId;
      createCityMutation.mutate(payload);
    }
  }

  const isCountrySaving = createCountryMutation.isPending || updateCountryMutation.isPending;
  const isCitySaving = createCityMutation.isPending || updateCityMutation.isPending;

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8"
      data-testid="page-admin-countries"
    >
      <div className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-countries-title">
            {t("admin.countriesTitle")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("admin.countriesDesc")}
          </p>
        </div>
        <Button onClick={openCreateCountry} data-testid="button-create-country">
          <Plus className="h-4 w-4 mr-2" />
          {t("admin.newCountry")}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12" data-testid="loading-countries">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : countries && countries.length > 0 ? (
        <div className="space-y-4">
          {countries.map((country) => {
            const isExpanded = expandedCountries.has(country.id);
            return (
              <Card key={country.id} data-testid={`card-country-${country.id}`}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleCountryExpanded(country.id)}>
                  <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-row flex-wrap items-center gap-2">
                        <Globe className="h-5 w-5 text-muted-foreground" />
                        <CardTitle className="text-lg" data-testid={`text-country-name-${country.id}`}>
                          {country.name}
                        </CardTitle>
                        <Badge variant="outline" data-testid={`badge-country-code-${country.id}`}>
                          {country.code}
                        </Badge>
                        <Badge
                          variant={country.isEnabled ? "default" : "secondary"}
                          data-testid={`badge-country-status-${country.id}`}
                        >
                          {country.isEnabled ? t("admin.active") : t("admin.disabled")}
                        </Badge>
                      </div>
                      <div className="flex flex-row flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span data-testid={`text-country-currency-${country.id}`}>
                          {t("admin.currency")}: {country.currency}
                        </span>
                        <span data-testid={`text-country-timezone-${country.id}`}>
                          {t("admin.timezone")}: {country.timezone}
                        </span>
                        <span data-testid={`text-country-language-${country.id}`}>
                          {t("admin.language")}: {country.defaultLanguage}
                        </span>
                      </div>
                      {country.paymentProviders && (country.paymentProviders as string[]).length > 0 && (
                        <div className="flex flex-row flex-wrap items-center gap-1">
                          <span className="text-sm text-muted-foreground mr-1">{t("admin.payments")}:</span>
                          {(country.paymentProviders as string[]).map((provider) => (
                            <Badge
                              key={provider}
                              variant="secondary"
                              data-testid={`badge-provider-${country.id}-${provider}`}
                            >
                              {provider}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditCountry(country);
                        }}
                        data-testid={`button-edit-country-${country.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteCountryId(country.id);
                          setDeleteCountryName(country.name);
                        }}
                        data-testid={`button-delete-country-${country.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                      <CollapsibleTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          data-testid={`button-toggle-cities-${country.id}`}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                  </CardHeader>
                  <CollapsibleContent>
                    <CardContent className="pt-0 space-y-4">
                      <div className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          {t("admin.cities")}
                        </h3>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateCity(country.id)}
                          data-testid={`button-add-city-${country.id}`}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {t("admin.addCity")}
                        </Button>
                      </div>
                      {country.cities && country.cities.length > 0 ? (
                        <div className="space-y-2">
                          {country.cities.map((city) => (
                            <div
                              key={city.id}
                              className="flex flex-row flex-wrap items-center justify-between gap-2 p-3 rounded-md border"
                              data-testid={`row-city-${city.id}`}
                            >
                              <div className="flex flex-row flex-wrap items-center gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium text-foreground" data-testid={`text-city-name-${city.id}`}>
                                  {city.name}
                                </span>
                                {city.state && (
                                  <span className="text-sm text-muted-foreground" data-testid={`text-city-state-${city.id}`}>
                                    ({city.state})
                                  </span>
                                )}
                                <Badge
                                  variant={city.isEnabled ? "default" : "secondary"}
                                  data-testid={`badge-city-status-${city.id}`}
                                >
                                  {city.isEnabled ? t("admin.active") : t("admin.disabled")}
                                </Badge>
                              </div>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openEditCity(city)}
                                data-testid={`button-edit-city-${city.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground py-4 text-center" data-testid={`text-no-cities-${country.id}`}>
                          {t("admin.noCitiesAdded")}
                        </p>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-muted-foreground" data-testid="text-no-countries">
              {t("admin.noCountriesFound")}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={countryDialogOpen} onOpenChange={(open) => { if (!open) closeCountryDialog(); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-country">
          <DialogHeader>
            <DialogTitle data-testid="text-country-dialog-title">
              {editingCountry ? t("admin.editCountry") : t("admin.createCountry")}
            </DialogTitle>
            <DialogDescription>
              {editingCountry ? t("admin.editCountryDesc") : t("admin.createCountryDesc")}
            </DialogDescription>
          </DialogHeader>
          <Form {...countryForm}>
            <form onSubmit={countryForm.handleSubmit(onCountrySubmit)} className="space-y-4">
              {!editingCountry && (
                <div className="space-y-1.5">
                  <FormLabel>{t("admin.selectCountryLabel")}</FormLabel>
                  <Select onValueChange={handleCountrySelect}>
                    <SelectTrigger data-testid="select-country-picker">
                      <SelectValue placeholder={t("admin.selectCountryPicker")} />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_DATA.map((c) => (
                        <SelectItem key={c.code} value={c.name}>
                          {c.name} ({c.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={countryForm.control}
                  name="code"
                  rules={{ required: t("admin.codeRequired") }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.code")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="BR"
                          {...field}
                          data-testid="input-country-code"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={countryForm.control}
                  name="name"
                  rules={{ required: t("admin.nameRequired") }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.nameField")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Brasil"
                          {...field}
                          data-testid="input-country-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={countryForm.control}
                  name="currency"
                  rules={{ required: t("admin.currencyRequired") }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.currency")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="BRL"
                          {...field}
                          readOnly
                          className="bg-muted"
                          data-testid="input-country-currency"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={countryForm.control}
                  name="timezone"
                  rules={{ required: t("admin.timezoneRequired") }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.timezone")}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-country-timezone">
                            <SelectValue placeholder="..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TIMEZONE_OPTIONS.map((tz) => (
                            <SelectItem key={tz} value={tz}>
                              {tz}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={countryForm.control}
                name="defaultLanguage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.defaultLanguage")}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-country-language">
                          <SelectValue placeholder="..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LANGUAGE_OPTIONS.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={countryForm.control}
                name="paymentProviders"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.paymentProviders")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="stripe, pix, cash"
                        {...field}
                        data-testid="input-country-providers"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={countryForm.control}
                name="isEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-3">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-country-enabled"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">{t("admin.active")}</FormLabel>
                  </FormItem>
                )}
              />
              <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeCountryDialog}
                  data-testid="button-cancel-country"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isCountrySaving}
                  data-testid="button-save-country"
                >
                  {isCountrySaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {editingCountry ? t("admin.update") : t("common.create")}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={cityDialogOpen} onOpenChange={(open) => { if (!open) closeCityDialog(); }}>
        <DialogContent className="max-w-md" data-testid="dialog-city">
          <DialogHeader>
            <DialogTitle data-testid="text-city-dialog-title">
              {editingCity ? t("admin.editCity") : t("admin.addCity")}
            </DialogTitle>
            <DialogDescription>
              {editingCity ? t("admin.editCityDesc") : t("admin.createCityDesc")}
            </DialogDescription>
          </DialogHeader>
          <Form {...cityForm}>
            <form onSubmit={cityForm.handleSubmit(onCitySubmit)} className="space-y-4">
              <FormField
                control={cityForm.control}
                name="name"
                rules={{ required: t("admin.cityNameRequired") }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.nameField")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="São Paulo"
                        {...field}
                        data-testid="input-city-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={cityForm.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.state")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="SP"
                        {...field}
                        data-testid="input-city-state"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={cityForm.control}
                name="isEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-3">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-city-enabled"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">{t("admin.active")}</FormLabel>
                  </FormItem>
                )}
              />
              <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeCityDialog}
                  data-testid="button-cancel-city"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isCitySaving}
                  data-testid="button-save-city"
                >
                  {isCitySaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {editingCity ? t("admin.update") : t("admin.add")}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteCountryId} onOpenChange={(open) => { if (!open) setDeleteCountryId(null); }}>
        <AlertDialogContent data-testid="dialog-delete-country">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.deleteCountryTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.deleteCountryDesc").replace("{name}", deleteCountryName)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-country">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteCountryId) deleteCountryMutation.mutate(deleteCountryId);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-country"
            >
              {deleteCountryMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
