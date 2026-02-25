import { useMoves } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  PackageOpen,
  LogIn,
  ShoppingBag,
  Truck,
  DollarSign,
  TrendingDown,
  LayoutDashboard,
  ClipboardList,
  UserCircle,
  ArrowRight,
  Calendar,
  Mail,
  Phone,
  CreditCard,
  User,
  Edit,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date-format";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";

interface CustomerStats {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSpent: number;
  avgOrderValue: number;
  memberSince: string | null;
  estimatedSavings: number;
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: moves, isLoading } = useMoves();
  const { t } = useTranslation();

  const { data: stats } = useQuery<CustomerStats>({
    queryKey: ["/api/dashboard/customer-stats"],
    enabled: !!user,
  });

  if (!user || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card className="max-w-lg mx-auto">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <PackageOpen className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold" data-testid="text-login-prompt">
              {t("customer.myMoves")}
            </h2>
            <p className="text-muted-foreground text-sm">
              {t("customer.loginToViewMoves")}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={() => {
                  window.location.href = "/api/login";
                }}
                data-testid="button-login-dashboard"
              >
                <LogIn className="w-4 h-4 mr-2" />
                {t("nav.login")}
              </Button>
              <Link href="/book">
                <Button
                  variant="outline"
                  className="w-full"
                  data-testid="button-browse-booking"
                >
                  {t("customer.bookAMove")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-pulse">
        <div className="h-10 w-64 bg-muted rounded-lg" />
        <div className="h-5 w-48 bg-muted rounded-lg" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-muted rounded-md" />
          ))}
        </div>
        <div className="h-10 w-80 bg-muted rounded-lg" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-muted rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  const activeMoves = moves?.filter((m) =>
    ["pending", "accepted", "in_progress"].includes(m.status)
  );
  const pastMoves = moves?.filter((m) =>
    ["completed", "cancelled"].includes(m.status)
  );
  const recentMoves = moves?.slice(0, 5);

  const totalOrders = stats?.totalOrders ?? moves?.length ?? 0;
  const activeOrders = stats?.activeOrders ?? activeMoves?.length ?? 0;
  const totalSpent = stats?.totalSpent ?? 0;
  const estimatedSavings = stats?.estimatedSavings ?? Math.round(totalSpent * 0.15);

  const firstName = user.firstName || "";
  const memberSince = stats?.memberSince
    ? formatDate(stats.memberSince)
    : user.createdAt
      ? formatDate(user.createdAt)
      : "";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <RoleSwitchBanner currentRole="customer" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-display font-bold text-foreground"
            data-testid="text-page-title"
          >
            {firstName
              ? `${t("nav.dashboard")} - ${firstName}`
              : t("nav.dashboard")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("customer.myMovesDesc")}
          </p>
        </div>
        <Link href="/book">
          <Button
            size="lg"
            className="shadow-lg shadow-primary/25"
            data-testid="button-book-move"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t("customer.bookAMove")}
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-total-orders">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Pedidos
            </CardTitle>
            <ShoppingBag className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div
              className="text-2xl font-bold text-foreground"
              data-testid="text-total-orders"
            >
              {totalOrders}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t("common.total")} {t("common.moves")}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-active-orders">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pedidos Ativos
            </CardTitle>
            <Truck className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div
              className="text-2xl font-bold text-foreground"
              data-testid="text-active-orders"
            >
              {activeOrders}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t("customer.activeMoves")}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-total-spent">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Gasto
            </CardTitle>
            <DollarSign className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div
              className="text-2xl font-bold text-foreground"
              data-testid="text-total-spent"
            >
              {formatCurrency(totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t("common.total")}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-estimated-savings">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Economia Estimada
            </CardTitle>
            <TrendingDown className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div
              className="text-2xl font-bold text-primary"
              data-testid="text-estimated-savings"
            >
              {formatCurrency(estimatedSavings)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              vs concorrentes
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 rounded-md">
          <TabsTrigger
            value="overview"
            className="rounded-md gap-1.5"
            data-testid="tab-overview"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline">Visão Geral</span>
          </TabsTrigger>
          <TabsTrigger
            value="orders"
            className="rounded-md gap-1.5"
            data-testid="tab-orders"
          >
            <ClipboardList className="w-4 h-4" />
            <span className="hidden sm:inline">Meus Pedidos</span>
          </TabsTrigger>
          <TabsTrigger
            value="profile"
            className="rounded-md gap-1.5"
            data-testid="tab-profile"
          >
            <UserCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Meu Perfil</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0">
                <CardTitle className="text-lg">Pedidos Recentes</CardTitle>
                <Link href="#" onClick={() => {}}>
                  <Badge variant="secondary" data-testid="badge-view-all-orders">
                    Ver todos
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </Badge>
                </Link>
              </CardHeader>
              <CardContent>
                {recentMoves && recentMoves.length > 0 ? (
                  <div className="space-y-3">
                    {recentMoves.map((move) => (
                      <div
                        key={move.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-md bg-muted/30 border border-border/40"
                        data-testid={`recent-order-${move.id}`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">
                            {move.pickupAddress}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {move.dropoffAddress}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-primary">
                            {formatCurrency(move.price, move.currency || undefined)}
                          </p>
                          <Badge
                            variant="outline"
                            className="text-[10px] capitalize"
                          >
                            {move.status === "pending"
                              ? t("status.pending")
                              : move.status === "accepted"
                                ? t("status.accepted")
                                : move.status === "in_progress"
                                  ? t("status.inProgress")
                                  : move.status === "completed"
                                    ? t("status.completed")
                                    : t("status.cancelled")}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    <PackageOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>{t("customer.noActiveMoves")}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Resumo de Gastos</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Total gasto
                    </span>
                    <span
                      className="text-sm font-semibold"
                      data-testid="text-spending-total"
                    >
                      {formatCurrency(totalSpent)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Valor médio por pedido
                    </span>
                    <span className="text-sm font-semibold" data-testid="text-avg-order">
                      {formatCurrency(stats?.avgOrderValue ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Pedidos completados
                    </span>
                    <span className="text-sm font-semibold" data-testid="text-completed-orders">
                      {stats?.completedOrders ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Economia estimada
                    </span>
                    <span
                      className="text-sm font-semibold text-primary"
                      data-testid="text-savings-summary"
                    >
                      {formatCurrency(estimatedSavings)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Ações Rápidas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Link href="/book">
                    <Button
                      className="w-full justify-start gap-2"
                      data-testid="button-quick-book"
                    >
                      <Plus className="w-4 h-4" />
                      {t("customer.bookAMove")}
                    </Button>
                  </Link>
                  <Link href="/profile">
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      data-testid="button-quick-profile"
                    >
                      <Edit className="w-4 h-4" />
                      Editar Perfil
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Truck className="w-5 h-5 text-primary" />
              {t("customer.activeMoves")}
            </h3>
            {activeMoves && activeMoves.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeMoves.map((move) => (
                  <MoveCard key={move.id} move={move} showTrack />
                ))}
              </div>
            ) : (
              <EmptyState
                title={t("customer.noActiveMoves")}
                description={t("customer.noActiveMovesDesc")}
                buttonText={t("customer.bookAMove")}
              />
            )}
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              {t("customer.pastHistory")}
            </h3>
            {pastMoves && pastMoves.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pastMoves.map((move) => (
                  <MoveCard key={move.id} move={move} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={t("customer.noPastMoves")}
                description={t("customer.noPastMovesDesc")}
                buttonText={t("customer.bookAMove")}
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0">
              <CardTitle className="text-lg">Meu Perfil</CardTitle>
              <Link href="/profile">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  data-testid="button-edit-profile"
                >
                  <Edit className="w-4 h-4" />
                  {t("common.edit")}
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-4 pb-4 border-b border-border/50">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                  <User className="w-8 h-8" />
                </div>
                <div>
                  <h3
                    className="text-lg font-semibold"
                    data-testid="text-profile-name"
                  >
                    {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
                      "—"}
                  </h3>
                  {memberSince && (
                    <p
                      className="text-sm text-muted-foreground"
                      data-testid="text-member-since"
                    >
                      Membro desde {memberSince}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                  <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p
                      className="text-sm font-medium truncate"
                      data-testid="text-profile-email"
                    >
                      {user.email || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                  <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Telefone</p>
                    <p
                      className="text-sm font-medium truncate"
                      data-testid="text-profile-phone"
                    >
                      {(profile as any)?.phone || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                  <CreditCard className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">CPF</p>
                    <p
                      className="text-sm font-medium truncate"
                      data-testid="text-profile-cpf"
                    >
                      {(profile as any)?.cpf || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Membro desde
                    </p>
                    <p
                      className="text-sm font-medium"
                      data-testid="text-profile-member-since"
                    >
                      {memberSince || "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link href="/profile">
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    data-testid="button-go-to-profile"
                  >
                    <Edit className="w-4 h-4" />
                    Editar Perfil Completo
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({
  title,
  description,
  buttonText,
}: {
  title: string;
  description: string;
  buttonText: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-md text-center">
      <div className="bg-muted p-4 rounded-full mb-4">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-bold text-foreground">{title}</h3>
      <p className="text-muted-foreground max-w-sm mt-2 mb-6">{description}</p>
      <Link href="/book">
        <Button variant="outline" data-testid="button-empty-book">
          {buttonText}
        </Button>
      </Link>
    </div>
  );
}
