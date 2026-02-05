import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Globe,
  MapPin,
  Plus,
  Pencil,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type { CountryWithCities, City } from "@shared/schema";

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
  const [countryDialogOpen, setCountryDialogOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState<CountryWithCities | null>(null);
  const [cityDialogOpen, setCityDialogOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [cityCountryId, setCityCountryId] = useState<number | null>(null);
  const [expandedCountries, setExpandedCountries] = useState<Set<number>>(new Set());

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
      toast({ title: "Country created successfully" });
      closeCountryDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create country", description: error.message, variant: "destructive" });
    },
  });

  const updateCountryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
      const res = await apiRequest("PATCH", `/api/admin/countries/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: "Country updated successfully" });
      closeCountryDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update country", description: error.message, variant: "destructive" });
    },
  });

  const createCityMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/cities", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: "City created successfully" });
      closeCityDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create city", description: error.message, variant: "destructive" });
    },
  });

  const updateCityMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, unknown> }) => {
      const res = await apiRequest("PATCH", `/api/admin/cities/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/countries"] });
      toast({ title: "City updated successfully" });
      closeCityDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update city", description: error.message, variant: "destructive" });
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
            Countries & Cities
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage countries and their cities for the logistics platform.
          </p>
        </div>
        <Button onClick={openCreateCountry} data-testid="button-create-country">
          <Plus className="h-4 w-4 mr-2" />
          New Country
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
                          {country.isEnabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </div>
                      <div className="flex flex-row flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span data-testid={`text-country-currency-${country.id}`}>
                          Currency: {country.currency}
                        </span>
                        <span data-testid={`text-country-timezone-${country.id}`}>
                          Timezone: {country.timezone}
                        </span>
                        <span data-testid={`text-country-language-${country.id}`}>
                          Language: {country.defaultLanguage}
                        </span>
                      </div>
                      {country.paymentProviders && (country.paymentProviders as string[]).length > 0 && (
                        <div className="flex flex-row flex-wrap items-center gap-1">
                          <span className="text-sm text-muted-foreground mr-1">Payments:</span>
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
                          Cities
                        </h3>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateCity(country.id)}
                          data-testid={`button-add-city-${country.id}`}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add City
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
                                  {city.isEnabled ? "Enabled" : "Disabled"}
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
                          No cities added yet.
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
              No countries found. Create one to get started.
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={countryDialogOpen} onOpenChange={(open) => { if (!open) closeCountryDialog(); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-country">
          <DialogHeader>
            <DialogTitle data-testid="text-country-dialog-title">
              {editingCountry ? "Edit Country" : "Create Country"}
            </DialogTitle>
          </DialogHeader>
          <Form {...countryForm}>
            <form onSubmit={countryForm.handleSubmit(onCountrySubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={countryForm.control}
                  name="code"
                  rules={{ required: "Code is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code</FormLabel>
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
                  rules={{ required: "Name is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Brazil"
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
                  rules={{ required: "Currency is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="BRL"
                          {...field}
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
                  rules={{ required: "Timezone is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Timezone</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="America/Sao_Paulo"
                          {...field}
                          data-testid="input-country-timezone"
                        />
                      </FormControl>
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
                    <FormLabel>Default Language</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="pt-BR"
                        {...field}
                        data-testid="input-country-language"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={countryForm.control}
                name="paymentProviders"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Providers</FormLabel>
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
                    <FormLabel className="!mt-0">Enabled</FormLabel>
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
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCountrySaving}
                  data-testid="button-save-country"
                >
                  {isCountrySaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {editingCountry ? "Update" : "Create"}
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
              {editingCity ? "Edit City" : "Add City"}
            </DialogTitle>
          </DialogHeader>
          <Form {...cityForm}>
            <form onSubmit={cityForm.handleSubmit(onCitySubmit)} className="space-y-4">
              <FormField
                control={cityForm.control}
                name="name"
                rules={{ required: "City name is required" }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Sao Paulo"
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
                    <FormLabel>State</FormLabel>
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
                    <FormLabel className="!mt-0">Enabled</FormLabel>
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
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCitySaving}
                  data-testid="button-save-city"
                >
                  {isCitySaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {editingCity ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
