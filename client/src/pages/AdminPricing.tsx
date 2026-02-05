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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Plus,
  Pencil,
  Trash2,
  Calculator,
  Loader2,
  DollarSign,
} from "lucide-react";

const VEHICLE_TYPES = [
  "motorcycle",
  "sedan",
  "minivan",
  "panelvan",
  "light_truck",
  "medium_truck",
  "heavy_truck",
] as const;

interface Country {
  id: number;
  code: string;
  name: string;
  currency: string;
}

interface City {
  id: number;
  name: string;
  state: string | null;
  countryId: number;
}

interface PricingRule {
  id: number;
  countryId: number;
  cityId: number | null;
  vehicleType: string;
  serviceType: string;
  baseFare: number;
  perKm: number;
  perMin: number;
  minFare: number;
  peakMultiplier: number;
  nightMultiplier: number;
  waitingFeePer10min: number;
  helpersFeeEach: number;
  extraStopFee: number;
  stairsFeePerFloor: number;
  gracePeriodMinutes: number;
  currency: string;
  isActive: boolean;
  country?: Country;
  city?: City | null;
}

interface PricingFormValues {
  countryId: string;
  cityId: string;
  vehicleType: string;
  baseFare: string;
  perKm: string;
  perMin: string;
  minFare: string;
  peakMultiplier: string;
  nightMultiplier: string;
  waitingFeePer10min: string;
  helpersFeeEach: string;
  extraStopFee: string;
  stairsFeePerFloor: string;
  gracePeriodMinutes: string;
  currency: string;
}

interface SimulationResult {
  baseFare: number;
  distanceCost: number;
  timeCost: number;
  helpersCost: number;
  stairsCost: number;
  extraStopsCost: number;
  waitingCost: number;
  subtotal: number;
  peakMultiplier: number;
  nightMultiplier: number;
  total: number;
  currency: string;
  minFareApplied: boolean;
}

function formatMoney(cents: number): string {
  return (cents / 100).toFixed(2);
}

const defaultFormValues: PricingFormValues = {
  countryId: "",
  cityId: "",
  vehicleType: "",
  baseFare: "0",
  perKm: "0",
  perMin: "0",
  minFare: "0",
  peakMultiplier: "1.0",
  nightMultiplier: "1.0",
  waitingFeePer10min: "0",
  helpersFeeEach: "0",
  extraStopFee: "0",
  stairsFeePerFloor: "0",
  gracePeriodMinutes: "10",
  currency: "BRL",
};

export default function AdminPricing() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [simulationResult, setSimulationResult] =
    useState<SimulationResult | null>(null);

  const [simRuleId, setSimRuleId] = useState("");
  const [simDistance, setSimDistance] = useState("10");
  const [simDuration, setSimDuration] = useState("30");
  const [simHelpers, setSimHelpers] = useState("0");
  const [simFloors, setSimFloors] = useState("0");
  const [simExtraStops, setSimExtraStops] = useState("0");
  const [simWaiting, setSimWaiting] = useState("0");
  const [simScheduledTime, setSimScheduledTime] = useState("");

  const { data: rules, isLoading: rulesLoading } = useQuery<PricingRule[]>({
    queryKey: ["/api/admin/pricing-rules"],
  });

  const { data: countries } = useQuery<Country[]>({
    queryKey: ["/api/admin/countries"],
  });

  const { data: cities } = useQuery<City[]>({
    queryKey: ["/api/admin/cities"],
  });

  const form = useForm<PricingFormValues>({
    defaultValues: defaultFormValues,
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/pricing-rules", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pricing-rules"] });
      toast({ title: "Pricing rule created" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create rule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: Record<string, unknown>;
    }) => {
      const res = await apiRequest(
        "PATCH",
        `/api/admin/pricing-rules/${id}`,
        data,
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pricing-rules"] });
      toast({ title: "Pricing rule updated" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update rule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/admin/pricing-rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pricing-rules"] });
      toast({ title: "Pricing rule deleted" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete rule",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const simulateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest(
        "POST",
        "/api/admin/pricing-rules/simulate",
        data,
      );
      return res.json();
    },
    onSuccess: (data: SimulationResult) => {
      setSimulationResult(data);
    },
    onError: (error: Error) => {
      toast({
        title: "Simulation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingRule(null);
    form.reset(defaultFormValues);
  }

  function openCreateDialog() {
    setEditingRule(null);
    form.reset(defaultFormValues);
    setDialogOpen(true);
  }

  function openEditDialog(rule: PricingRule) {
    setEditingRule(rule);
    form.reset({
      countryId: String(rule.countryId),
      cityId: rule.cityId ? String(rule.cityId) : "",
      vehicleType: rule.vehicleType,
      baseFare: String(rule.baseFare),
      perKm: String(rule.perKm),
      perMin: String(rule.perMin),
      minFare: String(rule.minFare),
      peakMultiplier: String(rule.peakMultiplier ?? 1.0),
      nightMultiplier: String(rule.nightMultiplier ?? 1.0),
      waitingFeePer10min: String(rule.waitingFeePer10min ?? 0),
      helpersFeeEach: String(rule.helpersFeeEach ?? 0),
      extraStopFee: String(rule.extraStopFee ?? 0),
      stairsFeePerFloor: String(rule.stairsFeePerFloor ?? 0),
      gracePeriodMinutes: String(rule.gracePeriodMinutes ?? 10),
      currency: rule.currency || "BRL",
    });
    setDialogOpen(true);
  }

  function onSubmit(values: PricingFormValues) {
    const payload = {
      countryId: parseInt(values.countryId),
      cityId: values.cityId && values.cityId !== "none" ? parseInt(values.cityId) : null,
      vehicleType: values.vehicleType,
      baseFare: parseInt(values.baseFare),
      perKm: parseInt(values.perKm),
      perMin: parseInt(values.perMin),
      minFare: parseInt(values.minFare),
      peakMultiplier: parseFloat(values.peakMultiplier),
      nightMultiplier: parseFloat(values.nightMultiplier),
      waitingFeePer10min: parseInt(values.waitingFeePer10min),
      helpersFeeEach: parseInt(values.helpersFeeEach),
      extraStopFee: parseInt(values.extraStopFee),
      stairsFeePerFloor: parseInt(values.stairsFeePerFloor),
      gracePeriodMinutes: parseInt(values.gracePeriodMinutes),
      currency: values.currency,
    };

    if (editingRule) {
      updateMutation.mutate({ id: editingRule.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleSimulate() {
    if (!simRuleId) return;
    const body: Record<string, unknown> = {
      pricingRuleId: parseInt(simRuleId),
      distanceKm: parseFloat(simDistance),
      durationMin: parseFloat(simDuration),
      helpersCount: parseInt(simHelpers),
      floorsCount: parseInt(simFloors),
      extraStopsCount: parseInt(simExtraStops),
      waitingMinutes: parseInt(simWaiting),
    };
    if (simScheduledTime) {
      body.scheduledTime = simScheduledTime;
    }
    simulateMutation.mutate(body);
  }

  function getCountryName(countryId: number): string {
    const c = countries?.find((c) => c.id === countryId);
    return c ? c.name : String(countryId);
  }

  function getCityName(cityId: number | null): string {
    if (!cityId) return "--";
    const c = cities?.find((c) => c.id === cityId);
    return c ? c.name : String(cityId);
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const watchedCountryId = form.watch("countryId");
  const filteredCities = cities?.filter(
    (c) => c.countryId === parseInt(watchedCountryId),
  );

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8"
      data-testid="page-admin-pricing"
    >
      <div className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold text-foreground"
            data-testid="text-pricing-title"
          >
            Pricing Rules
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage pricing rules and test with the simulator.
          </p>
        </div>
        <Button
          onClick={openCreateDialog}
          data-testid="button-create-pricing-rule"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Rule
        </Button>
      </div>

      <Card data-testid="card-pricing-rules-table">
        <CardHeader>
          <CardTitle className="text-lg">All Pricing Rules</CardTitle>
        </CardHeader>
        <CardContent>
          {rulesLoading ? (
            <div
              className="flex items-center justify-center py-12"
              data-testid="loading-pricing-rules"
            >
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : rules && rules.length > 0 ? (
            <div className="overflow-x-auto">
              <Table data-testid="table-pricing-rules">
                <TableHeader>
                  <TableRow>
                    <TableHead>Country</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Vehicle Type</TableHead>
                    <TableHead>Base Fare</TableHead>
                    <TableHead>Per KM</TableHead>
                    <TableHead>Per Min</TableHead>
                    <TableHead>Min Fare</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow
                      key={rule.id}
                      data-testid={`row-pricing-rule-${rule.id}`}
                    >
                      <TableCell data-testid={`text-country-${rule.id}`}>
                        {rule.country?.name || getCountryName(rule.countryId)}
                      </TableCell>
                      <TableCell data-testid={`text-city-${rule.id}`}>
                        {rule.city?.name || getCityName(rule.cityId)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" data-testid={`badge-vehicle-${rule.id}`}>
                          {rule.vehicleType}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-base-fare-${rule.id}`}>
                        {formatMoney(rule.baseFare)}
                      </TableCell>
                      <TableCell data-testid={`text-per-km-${rule.id}`}>
                        {formatMoney(rule.perKm)}
                      </TableCell>
                      <TableCell data-testid={`text-per-min-${rule.id}`}>
                        {formatMoney(rule.perMin)}
                      </TableCell>
                      <TableCell data-testid={`text-min-fare-${rule.id}`}>
                        {formatMoney(rule.minFare)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditDialog(rule)}
                            data-testid={`button-edit-rule-${rule.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(rule.id)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-rule-${rule.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div
              className="text-center py-12 text-muted-foreground"
              data-testid="text-no-pricing-rules"
            >
              No pricing rules found. Create one to get started.
            </div>
          )}
        </CardContent>
      </Card>

      <Card data-testid="card-pricing-simulator">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap text-lg">
            <Calculator className="h-5 w-5" />
            Pricing Simulator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sim-rule">Pricing Rule</Label>
              <Select
                value={simRuleId}
                onValueChange={setSimRuleId}
              >
                <SelectTrigger data-testid="select-sim-rule">
                  <SelectValue placeholder="Select rule" />
                </SelectTrigger>
                <SelectContent>
                  {rules?.map((rule) => (
                    <SelectItem
                      key={rule.id}
                      value={String(rule.id)}
                      data-testid={`option-sim-rule-${rule.id}`}
                    >
                      {rule.country?.name || getCountryName(rule.countryId)} -{" "}
                      {rule.vehicleType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-distance">Distance (km)</Label>
              <Input
                id="sim-distance"
                type="number"
                value={simDistance}
                onChange={(e) => setSimDistance(e.target.value)}
                data-testid="input-sim-distance"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-duration">Duration (min)</Label>
              <Input
                id="sim-duration"
                type="number"
                value={simDuration}
                onChange={(e) => setSimDuration(e.target.value)}
                data-testid="input-sim-duration"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-helpers">Helpers</Label>
              <Input
                id="sim-helpers"
                type="number"
                value={simHelpers}
                onChange={(e) => setSimHelpers(e.target.value)}
                data-testid="input-sim-helpers"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-floors">Floors</Label>
              <Input
                id="sim-floors"
                type="number"
                value={simFloors}
                onChange={(e) => setSimFloors(e.target.value)}
                data-testid="input-sim-floors"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-extra-stops">Extra Stops</Label>
              <Input
                id="sim-extra-stops"
                type="number"
                value={simExtraStops}
                onChange={(e) => setSimExtraStops(e.target.value)}
                data-testid="input-sim-extra-stops"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-waiting">Waiting (min)</Label>
              <Input
                id="sim-waiting"
                type="number"
                value={simWaiting}
                onChange={(e) => setSimWaiting(e.target.value)}
                data-testid="input-sim-waiting"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sim-scheduled">Scheduled Time</Label>
              <Input
                id="sim-scheduled"
                type="datetime-local"
                value={simScheduledTime}
                onChange={(e) => setSimScheduledTime(e.target.value)}
                data-testid="input-sim-scheduled"
              />
            </div>
          </div>
          <Button
            onClick={handleSimulate}
            disabled={!simRuleId || simulateMutation.isPending}
            data-testid="button-simulate"
          >
            {simulateMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Calculator className="h-4 w-4 mr-2" />
            )}
            Simulate
          </Button>

          {simulationResult && (
            <Card data-testid="card-simulation-result">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap text-base">
                  <DollarSign className="h-4 w-4" />
                  Price Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Base Fare
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-base-fare"
                    >
                      {formatMoney(simulationResult.baseFare)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Distance Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-distance-cost"
                    >
                      {formatMoney(simulationResult.distanceCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Time Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-time-cost"
                    >
                      {formatMoney(simulationResult.timeCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Helpers Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-helpers-cost"
                    >
                      {formatMoney(simulationResult.helpersCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Stairs Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-stairs-cost"
                    >
                      {formatMoney(simulationResult.stairsCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Extra Stops Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-extra-stops-cost"
                    >
                      {formatMoney(simulationResult.extraStopsCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Waiting Cost
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-waiting-cost"
                    >
                      {formatMoney(simulationResult.waitingCost)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Subtotal
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-subtotal"
                    >
                      {formatMoney(simulationResult.subtotal)}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Peak Multiplier
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-peak-multiplier"
                    >
                      x{simulationResult.peakMultiplier}
                    </span>
                  </div>
                  <div className="flex flex-row flex-wrap items-center justify-between gap-1">
                    <span className="text-sm text-muted-foreground">
                      Night Multiplier
                    </span>
                    <span
                      className="text-sm font-medium text-foreground"
                      data-testid="text-sim-night-multiplier"
                    >
                      x{simulationResult.nightMultiplier}
                    </span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t flex flex-row flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-semibold text-foreground">
                      Total
                    </span>
                    {simulationResult.minFareApplied && (
                      <Badge
                        variant="secondary"
                        data-testid="badge-min-fare-applied"
                      >
                        Min fare applied
                      </Badge>
                    )}
                  </div>
                  <span
                    className="text-xl font-bold text-foreground"
                    data-testid="text-sim-total"
                  >
                    {simulationResult.currency}{" "}
                    {formatMoney(simulationResult.total)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent
          className="max-w-2xl max-h-[90vh] overflow-y-auto"
          data-testid="dialog-pricing-rule-form"
        >
          <DialogHeader>
            <DialogTitle>
              {editingRule ? "Edit Pricing Rule" : "Create Pricing Rule"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="countryId"
                  rules={{ required: "Country is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-country">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {countries?.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name} ({c.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="cityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City (optional)</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-city">
                            <SelectValue placeholder="All cities" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">All cities</SelectItem>
                          {filteredCities?.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name}
                              {c.state ? ` (${c.state})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vehicleType"
                  rules={{ required: "Vehicle type is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vehicle Type</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-vehicle-type">
                            <SelectValue placeholder="Select vehicle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {VEHICLE_TYPES.map((vt) => (
                            <SelectItem key={vt} value={vt}>
                              {vt.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currency"
                  rules={{ required: "Currency is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          data-testid="input-currency"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="baseFare"
                  rules={{ required: "Required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Base Fare (cents)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-base-fare"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="perKm"
                  rules={{ required: "Required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Per KM (cents)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-per-km"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="perMin"
                  rules={{ required: "Required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Per Min (cents)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-per-min"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="minFare"
                  rules={{ required: "Required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Fare (cents)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-min-fare"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="peakMultiplier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Peak Multiplier</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          {...field}
                          data-testid="input-peak-multiplier"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nightMultiplier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Night Multiplier</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          {...field}
                          data-testid="input-night-multiplier"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gracePeriodMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Grace Period (min)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-grace-period"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="waitingFeePer10min"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Waiting/10min</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-waiting-fee"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="helpersFeeEach"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Helpers Fee Each</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-helpers-fee"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="extraStopFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Extra Stop Fee</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-extra-stop-fee"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="stairsFeePerFloor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stairs/Floor</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          data-testid="input-stairs-fee"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDialog}
                  data-testid="button-cancel-form"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  data-testid="button-save-pricing-rule"
                >
                  {isSaving && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingRule ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
