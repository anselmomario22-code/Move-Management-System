import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  Truck,
  CheckCircle,
  DollarSign,
  Users,
  AlertTriangle,
  Shield,
  Loader2,
} from "lucide-react";

interface DashboardStats {
  totalMoves: number;
  activeMoves: number;
  completedMoves: number;
  completedToday: number;
  totalDrivers: number;
  driversOnline: number;
  totalCustomers: number;
  revenue: number;
  failedPayments: number;
}

function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { toast } = useToast();
  const [bootstrapSecret, setBootstrapSecret] = useState("");

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats/dashboard"],
  });

  const { data: shipments, isLoading: shipmentsLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/shipments"],
  });

  const bootstrapMutation = useMutation({
    mutationFn: async (secret: string) => {
      const res = await apiRequest("POST", "/api/admin/bootstrap", { secret });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
      toast({
        title: "Bootstrap successful",
        description: "Your account has been upgraded to admin.",
      });
      setBootstrapSecret("");
    },
    onError: (error: Error) => {
      toast({
        title: "Bootstrap failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const kpiCards = [
    {
      title: "Total Shipments",
      value: stats?.totalMoves ?? 0,
      icon: Package,
      testId: "kpi-total-shipments",
    },
    {
      title: "Active Shipments",
      value: stats?.activeMoves ?? 0,
      icon: Truck,
      testId: "kpi-active-shipments",
    },
    {
      title: "Completed Today",
      value: stats?.completedToday ?? 0,
      icon: CheckCircle,
      testId: "kpi-completed-today",
    },
    {
      title: "Revenue",
      value: formatBRL(stats?.revenue ?? 0),
      icon: DollarSign,
      testId: "kpi-revenue",
    },
    {
      title: "Drivers Online",
      value: stats?.driversOnline ?? 0,
      icon: Users,
      testId: "kpi-drivers-online",
    },
    {
      title: "Failed Payments",
      value: stats?.failedPayments ?? 0,
      icon: AlertTriangle,
      testId: "kpi-failed-payments",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1
          className="text-3xl font-bold text-foreground"
          data-testid="text-admin-title"
        >
          Admin Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          MAAV platform overview and management.
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList data-testid="tabs-admin-sections">
          <TabsTrigger value="overview" data-testid="tab-overview">
            Overview
          </TabsTrigger>
          <TabsTrigger value="shipments" data-testid="tab-shipments">
            Shipments
          </TabsTrigger>
          <TabsTrigger value="pricing" data-testid="tab-pricing">
            Pricing
          </TabsTrigger>
          <TabsTrigger value="countries" data-testid="tab-countries">
            Countries
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                    <div className="h-4 w-24 bg-muted rounded animate-pulse" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-7 w-16 bg-muted rounded animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {kpiCards.map((kpi) => (
                <Card key={kpi.testId} data-testid={kpi.testId}>
                  <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {kpi.title}
                    </CardTitle>
                    <kpi.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-foreground">
                      {kpi.value}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">
              Recent Shipments
            </h2>
            {shipmentsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <div className="h-5 w-full bg-muted rounded animate-pulse" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : shipments && shipments.length > 0 ? (
              <div className="space-y-3">
                {shipments.slice(0, 10).map((shipment: any, index: number) => (
                  <Card
                    key={shipment.id ?? index}
                    data-testid={`card-shipment-${shipment.id ?? index}`}
                  >
                    <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-foreground">
                          Shipment #{shipment.id}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {shipment.pickupAddress || "N/A"} →{" "}
                          {shipment.deliveryAddress || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {shipment.price != null && (
                          <span
                            className="text-sm font-medium text-foreground"
                            data-testid={`text-shipment-price-${shipment.id}`}
                          >
                            {formatBRL(shipment.price)}
                          </span>
                        )}
                        <Badge
                          variant={
                            shipment.status === "completed"
                              ? "default"
                              : shipment.status === "cancelled"
                                ? "destructive"
                                : "secondary"
                          }
                          data-testid={`badge-shipment-status-${shipment.id}`}
                        >
                          {shipment.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-muted-foreground">
                  No shipments found.
                </CardContent>
              </Card>
            )}
          </div>

          {profile && profile.role !== "admin" && (
            <Card data-testid="card-admin-bootstrap">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <Shield className="h-5 w-5 text-primary" />
                  Admin Bootstrap
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Enter the admin secret key to upgrade your account to admin
                  role.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (bootstrapSecret.trim()) {
                      bootstrapMutation.mutate(bootstrapSecret.trim());
                    }
                  }}
                  className="flex flex-row flex-wrap items-center gap-3"
                >
                  <Input
                    type="password"
                    placeholder="Admin secret key"
                    value={bootstrapSecret}
                    onChange={(e) => setBootstrapSecret(e.target.value)}
                    className="max-w-sm"
                    data-testid="input-bootstrap-secret"
                  />
                  <Button
                    type="submit"
                    disabled={
                      bootstrapMutation.isPending || !bootstrapSecret.trim()
                    }
                    data-testid="button-bootstrap-submit"
                  >
                    {bootstrapMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    Activate Admin
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="shipments">
          <div
            className="p-8 text-center text-muted-foreground"
            data-testid="placeholder-shipments"
          >
            Shipments management coming soon.
          </div>
        </TabsContent>

        <TabsContent value="pricing">
          <div
            className="p-8 text-center text-muted-foreground"
            data-testid="placeholder-pricing"
          >
            Pricing configuration coming soon.
          </div>
        </TabsContent>

        <TabsContent value="countries">
          <div
            className="p-8 text-center text-muted-foreground"
            data-testid="placeholder-countries"
          >
            Countries management coming soon.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
