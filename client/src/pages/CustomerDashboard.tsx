import { useState, useEffect, useRef, useCallback } from "react";
import { useMoves } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  Edit,
  Package,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { formatCurrency } from "@/lib/currency";
import { formatDate, formatDateSmart } from "@/lib/date-format";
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
  const [activeTab, setActiveTab] = useState("overview");
  const [scrollToMoveId, setScrollToMoveId] = useState<number | null>(null);

  const handleRecentOrderClick = useCallback((moveId: number) => {
    setActiveTab("orders");
    setScrollToMoveId(moveId);
  }, []);

  useEffect(() => {
    if (scrollToMoveId && activeTab === "orders") {
      const timer = setTimeout(() => {
        const el = document.querySelector(`[data-testid="move-card-${scrollToMoveId}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("ring-2", "ring-primary", "ring-offset-2");
          setTimeout(() => {
            el.classList.remove("ring-2", "ring-primary", "ring-offset-2");
          }, 2000);
        }
        setScrollToMoveId(null);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [scrollToMoveId, activeTab]);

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="w-14 h-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-10 w-80" />
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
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
  const recentMoves = moves
    ? [...moves].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      }).slice(0, 5)
    : undefined;

  const totalOrders = stats?.totalOrders ?? moves?.length ?? 0;
  const activeOrders = stats?.activeOrders ?? activeMoves?.length ?? 0;
  const totalSpent = stats?.totalSpent ?? 0;
  const estimatedSavings = stats?.estimatedSavings ?? Math.round(totalSpent * 0.15);

  const firstName = user.firstName || "";
  const lastName = user.lastName || "";
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "U";
  const memberSince = stats?.memberSince
    ? formatDate(stats.memberSince)
    : user.createdAt
      ? formatDate(user.createdAt)
      : "";

  const kpiCards = [
    {
      id: "total-orders",
      label: "Total de Pedidos",
      value: totalOrders,
      formatted: String(totalOrders),
      subtitle: `${stats?.completedOrders ?? 0} completados`,
      icon: ShoppingBag,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
    },
    {
      id: "active-orders",
      label: "Pedidos Ativos",
      value: activeOrders,
      formatted: String(activeOrders),
      subtitle: "em andamento",
      icon: Truck,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
    },
    {
      id: "total-spent",
      label: "Total Gasto",
      value: totalSpent,
      formatted: formatCurrency(totalSpent),
      subtitle: `${t("common.total")}`,
      icon: DollarSign,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      id: "estimated-savings",
      label: "Economia Estimada",
      value: estimatedSavings,
      formatted: formatCurrency(estimatedSavings),
      subtitle: "vs concorrentes",
      icon: TrendingDown,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <RoleSwitchBanner currentRole="customer" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-14 h-14 border-2 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1
              className="text-2xl sm:text-3xl font-bold text-foreground"
              data-testid="text-page-title"
            >
              {firstName ? `Olá, ${firstName}!` : t("nav.dashboard")}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5" data-testid="text-member-since-header">
              {memberSince
                ? `Membro desde ${memberSince}`
                : t("customer.myMovesDesc")}
            </p>
          </div>
        </div>
        <Link href="/book">
          <Button
            size="lg"
            data-testid="button-book-move"
          >
            <Plus className="w-5 h-5 mr-2" />
            Novo Envio
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.id} data-testid={`card-${kpi.id}`}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs sm:text-sm font-medium text-muted-foreground truncate">
                  {kpi.label}
                </span>
                <div className={`w-8 h-8 rounded-md ${kpi.iconBg} flex items-center justify-center shrink-0`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.iconColor}`} />
                </div>
              </div>
              <div
                className="text-xl sm:text-2xl font-bold text-foreground"
                data-testid={`text-${kpi.id}`}
              >
                {kpi.formatted}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {kpi.subtitle}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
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
            {activeOrders > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">
                {activeOrders}
              </Badge>
            )}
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
                <CardTitle className="text-lg font-semibold">Pedidos Recentes</CardTitle>
                <Link href="#" onClick={() => {
                  const tabTrigger = document.querySelector('[data-testid="tab-orders"]') as HTMLElement;
                  tabTrigger?.click();
                }}>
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
                        className="p-3 rounded-md bg-muted/30 border border-border/40 space-y-2 cursor-pointer hover:bg-muted/50 hover:border-primary/30 transition-all duration-200"
                        data-testid={`recent-order-${move.id}`}
                        onClick={() => handleRecentOrderClick(move.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === "Enter") handleRecentOrderClick(move.id); }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDateSmart(move.createdAt, t("common.today"))}
                          </div>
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
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">
                              {move.pickupAddress}
                            </p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {move.dropoffAddress}
                            </p>
                          </div>
                          <p className="text-sm font-semibold text-primary shrink-0">
                            {formatCurrency(move.price, move.currency || undefined)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 text-muted-foreground text-sm">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                      <Package className="w-6 h-6 opacity-50" />
                    </div>
                    <p className="font-medium">{t("customer.noActiveMoves")}</p>
                    <p className="text-xs mt-1">Faça seu primeiro envio agora</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Resumo de Gastos</CardTitle>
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
                    <span className="text-sm font-semibold flex items-center gap-1.5" data-testid="text-completed-orders">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {stats?.completedOrders ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Pedidos cancelados
                    </span>
                    <span className="text-sm font-semibold" data-testid="text-cancelled-orders">
                      {stats?.cancelledOrders ?? 0}
                    </span>
                  </div>
                  <div className="border-t border-border/50 pt-3 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Economia estimada
                    </span>
                    <span
                      className="text-sm font-bold text-primary"
                      data-testid="text-savings-summary"
                    >
                      {formatCurrency(estimatedSavings)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:border-primary/30">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Ações Rápidas</CardTitle>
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

        <TabsContent value="orders" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold">
                {t("customer.activeMoves")}
              </h3>
              {activeMoves && activeMoves.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {activeMoves.length}
                </Badge>
              )}
            </div>
            {activeMoves && activeMoves.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeMoves.map((move) => (
                  <MoveCard key={move.id} move={move} showTrack showEdit />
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
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
                <Calendar className="w-4 h-4 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">
                {t("customer.pastHistory")}
              </h3>
              {pastMoves && pastMoves.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {pastMoves.length}
                </Badge>
              )}
            </div>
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
              <CardTitle className="text-lg font-semibold">Meu Perfil</CardTitle>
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
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4 pb-5 border-b border-border/50">
                <Avatar className="w-16 h-16 border-2 border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3
                    className="text-lg font-semibold"
                    data-testid="text-profile-name"
                  >
                    {[user.firstName, user.lastName].filter(Boolean).join(" ") || "—"}
                  </h3>
                  {memberSince && (
                    <p
                      className="text-sm text-muted-foreground"
                      data-testid="text-member-since"
                    >
                      Membro desde {memberSince}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <Badge variant="secondary" className="text-xs">
                      Cliente
                    </Badge>
                    {totalOrders > 0 && (
                      <Badge variant="outline" className="text-xs">
                        {totalOrders} {totalOrders === 1 ? "pedido" : "pedidos"}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                  <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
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
                  <div className="w-8 h-8 rounded-md bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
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
                  <div className="w-8 h-8 rounded-md bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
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
                  <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                  </div>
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
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-bold text-foreground">{title}</h3>
      <p className="text-muted-foreground max-w-sm mt-2 mb-6 text-sm">{description}</p>
      <Link href="/book">
        <Button variant="outline" data-testid="button-empty-book">
          <Plus className="w-4 h-4 mr-2" />
          {buttonText}
        </Button>
      </Link>
    </div>
  );
}
