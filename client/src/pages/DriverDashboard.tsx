import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMoves, useUpdateMoveStatus } from "@/hooks/use-moves";
import { useProfile, useToggleAvailability } from "@/hooks/use-profiles";
import { formatDate } from "@/lib/date-format";
import { MoveCard } from "@/components/MoveCard";
import { ProofOfDelivery } from "@/components/ProofOfDelivery";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import {
  Briefcase, Clock, CheckCircle, Navigation, MapPin, Loader2,
  FileText, Wallet, Power, Star, TrendingUp, Calendar,
  User, Truck, ShieldCheck, DollarSign, BarChart3, Eye,
  Phone, Mail, Palette, Hash, Award, Target
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { MoveWithDetails } from "@shared/schema";
import { useTranslation } from "@/lib/i18n";
import { formatCurrency } from "@/lib/currency";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";

interface DriverStats {
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
  totalEarnings: number;
  pendingEarnings: number;
  avgRating: number;
  totalReviews: number;
  memberSince: string | null;
  thisMonthEarnings: number;
  thisMonthJobs: number;
  onlineStatus: boolean;
}

export default function DriverDashboard() {
  const { data: moves, isLoading } = useMoves();
  const { data: profile } = useProfile();
  const toggleAvailability = useToggleAvailability();
  const updateStatus = useUpdateMoveStatus();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [showProofModal, setShowProofModal] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [lastLocation, setLastLocation] = useState<{ lat: number; lng: number } | null>(null);
  const locationUpdateInFlight = useRef(false);

  const { data: onboardingStatus } = useQuery<{
    hasDriverProfile: boolean;
    onboardingCompleted: boolean;
    verificationStatus: string | null;
    verificationNotes?: string;
  }>({
    queryKey: ['/api/driver/onboarding-status'],
  });

  useEffect(() => {
    if (onboardingStatus && onboardingStatus.hasDriverProfile && !onboardingStatus.onboardingCompleted) {
      setLocation('/driver-onboarding');
    }
  }, [onboardingStatus, setLocation]);

  const { data: driverStats } = useQuery<DriverStats>({
    queryKey: ['/api/dashboard/driver-stats'],
    enabled: !onboardingStatus || (onboardingStatus.onboardingCompleted && onboardingStatus.verificationStatus === 'approved'),
  });

  if (onboardingStatus?.hasDriverProfile && !onboardingStatus?.onboardingCompleted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (onboardingStatus?.hasDriverProfile && onboardingStatus?.onboardingCompleted && onboardingStatus?.verificationStatus === 'pending') {
    return (
      <div className="container max-w-lg mx-auto px-4 py-16 text-center">
        <Card className="p-8">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-primary mb-4" data-testid="text-pending-title">
            {t("driver.pendingApproval") || "Cadastro em análise"}
          </h2>
          <p className="text-muted-foreground mb-2" data-testid="text-pending-message">
            Seus documentos estão sendo analisados pela equipe MAAV.
          </p>
          <p className="text-muted-foreground">
            A aprovação será realizada em até <strong>24 a 48 horas</strong>.
          </p>
          <p className="text-sm text-muted-foreground/70 mt-4">
            Você receberá um e-mail assim que seu cadastro for aprovado.
          </p>
        </Card>
      </div>
    );
  }

  if (onboardingStatus?.hasDriverProfile && onboardingStatus?.verificationStatus === 'rejected') {
    return (
      <div className="container max-w-lg mx-auto px-4 py-16 text-center">
        <Card className="p-8">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold text-destructive mb-4" data-testid="text-rejected-title">
            Cadastro não aprovado
          </h2>
          <p className="text-muted-foreground mb-2">
            Infelizmente seu cadastro não foi aprovado neste momento.
          </p>
          {onboardingStatus.verificationNotes && (
            <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4 my-4 text-left">
              <p className="text-sm font-semibold text-destructive mb-1">Motivo:</p>
              <p className="text-sm text-muted-foreground">{onboardingStatus.verificationNotes}</p>
            </div>
          )}
          <Button onClick={() => setLocation('/driver-onboarding')} className="mt-4" data-testid="button-resubmit">
            Corrigir e reenviar documentos
          </Button>
        </Card>
      </div>
    );
  }

  const activeJobs = moves?.filter(m => ['accepted', 'in_progress'].includes(m.status)) || [];
  const completedJobs = moves?.filter(m => m.status === 'completed') || [];
  const cancelledJobs = moves?.filter(m => m.status === 'cancelled') || [];
  const historyJobs = moves?.filter(m => ['completed', 'cancelled'].includes(m.status)) || [];
  const inProgressJob = activeJobs.find(m => m.status === 'in_progress');
  const inProgressJobIdRef = useRef<number | null>(null);
  inProgressJobIdRef.current = inProgressJob?.id ?? null;

  const driverFirstName = (profile as any)?.user?.firstName || '';
  const driverLastName = (profile as any)?.user?.lastName || '';
  const driverName = `${driverFirstName} ${driverLastName}`.trim() || t("driver.dashboard");
  const driverInitials = `${driverFirstName.charAt(0)}${driverLastName.charAt(0)}`.toUpperCase() || 'M';

  const sendLocationUpdate = useCallback(() => {
    const jobId = inProgressJobIdRef.current;
    if (!jobId || !navigator.geolocation || locationUpdateInFlight.current) return;

    locationUpdateInFlight.current = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLastLocation({ lat: latitude, lng: longitude });
        apiRequest("PATCH", `/api/moves/${jobId}/driver-location`, { lat: latitude, lng: longitude })
          .then(r => r.json())
          .catch(() => {})
          .finally(() => { locationUpdateInFlight.current = false; });
      },
      (error) => {
        console.error("Location error:", error);
        locationUpdateInFlight.current = false;
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    if (!inProgressJob || !isTracking) return;

    sendLocationUpdate();
    const interval = setInterval(sendLocationUpdate, 15000);

    return () => clearInterval(interval);
  }, [inProgressJob?.id, isTracking, sendLocationUpdate]);

  useEffect(() => {
    if (inProgressJob && !isTracking) {
      setIsTracking(true);
    }
    if (!inProgressJob && isTracking) {
      setIsTracking(false);
    }
  }, [inProgressJob?.id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-muted rounded-full" />
            <div className="space-y-2">
              <div className="h-7 w-48 bg-muted rounded" />
              <div className="h-4 w-32 bg-muted rounded" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-28 bg-muted rounded-md" />)}
          </div>
          <div className="h-64 bg-muted rounded-md" />
        </div>
      </div>
    );
  }

  const handleStatusUpdate = (id: number, currentStatus: string) => {
    if (currentStatus === 'in_progress') {
      setShowProofModal(id);
      return;
    }

    const nextStatus = 'in_progress';
    updateStatus.mutate({ id, status: nextStatus as any }, {
      onSuccess: () => {
        toast({
          title: t("driver.moveStarted"),
          description: t("driver.locationShared"),
        });
        setIsTracking(true);
      }
    });
  };

  const handleDeliveryComplete = () => {
    if (!showProofModal) return;

    updateStatus.mutate({ id: showProofModal, status: 'completed' }, {
      onSuccess: () => {
        toast({
          title: t("driver.moveCompleted"),
          description: t("driver.moveCompletedDesc"),
        });
        setShowProofModal(null);
        setIsTracking(false);
        queryClient.invalidateQueries({ queryKey: ['/api/moves'] });
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard/driver-stats'] });
      }
    });
  };

  const stats = driverStats || {
    totalJobs: (completedJobs.length + activeJobs.length),
    activeJobs: activeJobs.length,
    completedJobs: completedJobs.length,
    totalEarnings: (profile as any)?.totalEarnings || 0,
    pendingEarnings: 0,
    avgRating: 0,
    totalReviews: 0,
    memberSince: null,
    thisMonthEarnings: 0,
    thisMonthJobs: 0,
    onlineStatus: profile?.isAvailable ?? false,
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalf = rating - fullStars >= 0.5;
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} className="w-3.5 h-3.5 fill-accent text-accent" />);
      } else if (i === fullStars && hasHalf) {
        stars.push(<Star key={i} className="w-3.5 h-3.5 fill-accent/50 text-accent" />);
      } else {
        stars.push(<Star key={i} className="w-3.5 h-3.5 text-muted-foreground/30" />);
      }
    }
    return stars;
  };

  const recentCompleted = completedJobs.slice(0, 3);

  const kpiCards = [
    {
      id: "total-earnings",
      icon: DollarSign,
      iconClass: "text-green-600 dark:text-green-400",
      bgClass: "bg-green-100 dark:bg-green-900/30",
      label: "Ganhos Totais",
      value: formatCurrency(stats.totalEarnings),
      testId: "card-total-earnings",
    },
    {
      id: "pending-earnings",
      icon: Clock,
      iconClass: "text-primary",
      bgClass: "bg-primary/10",
      label: "Pendente",
      value: formatCurrency(stats.pendingEarnings),
      testId: "card-pending-earnings",
    },
    {
      id: "completed-jobs",
      icon: CheckCircle,
      iconClass: "text-primary",
      bgClass: "bg-primary/10",
      label: "Trabalhos Conclu\u00eddos",
      value: String(stats.completedJobs),
      testId: "card-completed-jobs",
    },
    {
      id: "avg-rating",
      icon: Star,
      iconClass: "text-accent",
      bgClass: "bg-accent/10",
      label: "Avaliação Média",
      value: stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '-',
      testId: "card-avg-rating",
      extra: "stars",
    },
    {
      id: "month-earnings",
      icon: TrendingUp,
      iconClass: "text-green-600 dark:text-green-400",
      bgClass: "bg-green-100 dark:bg-green-900/30",
      label: "Ganhos do M\u00eas",
      value: formatCurrency(stats.thisMonthEarnings),
      testId: "card-month-earnings",
    },
    {
      id: "month-jobs",
      icon: BarChart3,
      iconClass: "text-primary",
      bgClass: "bg-primary/10",
      label: "Trabalhos do M\u00eas",
      value: String(stats.thisMonthJobs),
      testId: "card-month-jobs",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <RoleSwitchBanner currentRole="driver" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-14 h-14 border-2 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-lg">
              {driverInitials}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-page-title">
              {driverName}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5" data-testid="text-page-subtitle">
              {t("driver.manageJobs")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-md border border-border/60 bg-card">
            <div className={`w-2.5 h-2.5 rounded-full ${profile?.isAvailable ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <span className="text-sm font-medium" data-testid="text-availability-status">
              {profile?.isAvailable ? t("common.online") : t("common.offline")}
            </span>
            <Switch
              checked={profile?.isAvailable ?? false}
              onCheckedChange={() => {
                toggleAvailability.mutate(undefined, {
                  onSuccess: (data) => {
                    toast({
                      title: data.isAvailable ? t("driver.youreOnline") : t("driver.youreOffline"),
                      description: data.isAvailable ? t("driver.canReceiveJobs") : t("driver.wontReceiveJobs"),
                    });
                    queryClient.invalidateQueries({ queryKey: ['/api/dashboard/driver-stats'] });
                  },
                  onError: (error) => {
                    toast({
                      title: t("driver.failedStatus"),
                      description: error instanceof Error ? error.message : "",
                      variant: "destructive",
                    });
                  }
                });
              }}
              disabled={toggleAvailability.isPending}
              data-testid="switch-availability"
            />
          </div>
          <Link href="/available-jobs">
            <Button data-testid="button-find-jobs">
              <Briefcase className="w-4 h-4 mr-2" />
              {t("nav.findJobs")}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.id} data-testid={kpi.testId}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-md ${kpi.bgClass}`}>
                    <Icon className={`w-4 h-4 ${kpi.iconClass}`} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium mb-1">{kpi.label}</p>
                <div className="flex items-center gap-1.5">
                  <p className="text-lg font-bold text-foreground" data-testid={`text-${kpi.id}`}>
                    {kpi.value}
                  </p>
                  {kpi.extra === "stars" && (
                    <div className="flex items-center gap-0.5" data-testid="stars-rating">
                      {renderStars(stats.avgRating)}
                    </div>
                  )}
                </div>
                {kpi.extra === "stars" && stats.totalReviews > 0 && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">({stats.totalReviews} avalia\u00e7\u00f5es)</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {inProgressJob && (
        <Card className="border-green-500/40 bg-green-50/50 dark:bg-green-950/20" data-testid="card-live-tracking">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-1">
              <CardTitle className="text-lg flex items-center gap-2">
                <Navigation className="w-5 h-5 text-green-600 dark:text-green-400 animate-pulse" />
                {t("driver.liveTracking")}
              </CardTitle>
              <Badge className="bg-green-600 text-white">{t("driver.sharingLocation")}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm text-muted-foreground">
                {lastLocation ? (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                    <span className="font-mono text-xs">{lastLocation.lat.toFixed(4)}, {lastLocation.lng.toFixed(4)}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t("driver.gettingLocation")}
                  </span>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={sendLocationUpdate}
                disabled={locationUpdateInFlight.current}
                data-testid="button-update-location"
              >
                {t("driver.updateNow")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showProofModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowProofModal(null)}>
          <div className="max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <ProofOfDelivery
              moveId={showProofModal}
              onComplete={handleDeliveryComplete}
            />
            <Button
              variant="ghost"
              className="w-full mt-2"
              onClick={() => setShowProofModal(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-muted/50 p-1 rounded-md flex-wrap">
          <TabsTrigger value="overview" className="rounded-md gap-1.5" data-testid="tab-overview">
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Vis&atilde;o Geral</span>
          </TabsTrigger>
          <TabsTrigger value="active" className="rounded-md gap-1.5" data-testid="tab-active">
            <Clock className="w-4 h-4" />
            <span className="hidden sm:inline">Trabalhos Ativos</span>
            {activeJobs.length > 0 && (
              <Badge variant="secondary" className="ml-1">{activeJobs.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-md gap-1.5" data-testid="tab-history">
            <CheckCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Hist&oacute;rico</span>
          </TabsTrigger>
          <TabsTrigger value="earnings" className="rounded-md gap-1.5" data-testid="tab-earnings">
            <Wallet className="w-4 h-4" />
            <span className="hidden sm:inline">Ganhos</span>
          </TabsTrigger>
          <TabsTrigger value="profile" className="rounded-md gap-1.5" data-testid="tab-profile">
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Meu Perfil</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6" data-testid="content-overview">
          <Card data-testid="card-career-stats">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" />
                Estat&iacute;sticas da Carreira
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Membro desde</p>
                  <p className="text-sm font-semibold" data-testid="text-member-since">
                    {stats.memberSince ? formatDate(stats.memberSince) : '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Total de Trabalhos</p>
                  <p className="text-sm font-semibold" data-testid="text-total-jobs-lifetime">
                    {stats.totalJobs}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Avalia&ccedil;&atilde;o M&eacute;dia</p>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '-'}</p>
                    <div className="flex gap-0.5">{renderStars(stats.avgRating)}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid sm:grid-cols-3 gap-4">
            <Link href="/driver/documents">
              <Card className="hover-elevate cursor-pointer h-full hover:border-primary/30" data-testid="link-documents">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="bg-primary/10 p-2.5 rounded-md">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm">{t("driver.documents")}</p>
                    <p className="text-xs text-muted-foreground">{t("driver.kycVerification")}</p>
                  </div>
                  {profile?.verificationStatus === 'approved' && (
                    <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 shrink-0">{t("common.verified")}</Badge>
                  )}
                </CardContent>
              </Card>
            </Link>
            <Link href="/driver/earnings">
              <Card className="hover-elevate cursor-pointer h-full hover:border-primary/30" data-testid="link-earnings">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="bg-green-100 dark:bg-green-900/30 p-2.5 rounded-md">
                    <Wallet className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm">{t("driver.earnings")}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(stats.totalEarnings)} {t("common.total")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/available-jobs">
              <Card className="hover-elevate cursor-pointer h-full hover:border-primary/30" data-testid="link-find-jobs">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="bg-primary/10 p-2.5 rounded-md">
                    <Target className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm">Encontrar Trabalhos</p>
                    <p className="text-xs text-muted-foreground">
                      {stats.activeJobs} {stats.activeJobs === 1 ? 'ativo' : 'ativos'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {recentCompleted.length > 0 && (
            <div>
              <h3 className="text-base font-semibold mb-3" data-testid="text-recent-completed-title">Trabalhos Recentes Conclu&iacute;dos</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentCompleted.map((move) => (
                  <MoveCard key={move.id} move={move} isDriverView />
                ))}
              </div>
            </div>
          )}

          {recentCompleted.length === 0 && activeJobs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-md text-center">
              <div className="bg-muted p-4 rounded-full mb-4">
                <Truck className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold text-foreground" data-testid="text-no-jobs-yet">Nenhum trabalho ainda</h3>
              <p className="text-muted-foreground max-w-sm mt-2 mb-4">
                Comece a aceitar trabalhos dispon&iacute;veis para construir seu hist&oacute;rico.
              </p>
              <Link href="/available-jobs">
                <Button data-testid="button-start-working">
                  <Briefcase className="w-4 h-4 mr-2" />
                  {t("nav.findJobs")}
                </Button>
              </Link>
            </div>
          )}
        </TabsContent>

        <TabsContent value="active" className="space-y-4" data-testid="content-active">
          {activeJobs.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {activeJobs.map((move) => (
                <MoveCard
                  key={move.id}
                  move={move}
                  isDriverView
                  onAction={() => handleStatusUpdate(move.id, move.status)}
                  actionLabel={move.status === 'accepted' ? t("driver.startMove") : t("driver.completeDelivery")}
                  actionVariant={move.status === 'in_progress' ? "default" : "secondary"}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-md text-center">
              <div className="bg-muted p-4 rounded-full mb-4">
                <Briefcase className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold text-foreground" data-testid="text-no-active-jobs">{t("driver.noActiveJobs")}</h3>
              <p className="text-muted-foreground max-w-sm mt-2 mb-4">{t("driver.browseJobs")}</p>
              <Link href="/available-jobs">
                <Button variant="outline" data-testid="button-browse-jobs">{t("nav.findJobs")}</Button>
              </Link>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4" data-testid="content-history">
          {historyJobs.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm text-muted-foreground" data-testid="text-history-count">
                  {historyJobs.length} {historyJobs.length === 1 ? 'trabalho' : 'trabalhos'} no hist&oacute;rico
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">
                    {completedJobs.length} conclu&iacute;dos
                  </Badge>
                  {cancelledJobs.length > 0 && (
                    <Badge variant="outline" className="bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400">
                      {cancelledJobs.length} cancelados
                    </Badge>
                  )}
                </div>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {historyJobs.map((move) => (
                  <MoveCard key={move.id} move={move} isDriverView />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-md text-center">
              <div className="bg-muted p-4 rounded-full mb-4">
                <CheckCircle className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold text-foreground" data-testid="text-no-history">{t("driver.noCompletedJobs")}</h3>
              <p className="text-muted-foreground max-w-sm mt-2">
                Seus trabalhos conclu&iacute;dos e cancelados aparecer&atilde;o aqui.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="earnings" className="space-y-6" data-testid="content-earnings">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card data-testid="card-earnings-total">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-green-100 dark:bg-green-900/30">
                    <DollarSign className="w-4 h-4 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-1">Ganhos Totais</p>
                <p className="text-xl font-bold text-foreground" data-testid="text-earnings-total">
                  {formatCurrency(stats.totalEarnings)}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-pending">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-primary/10">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-1">Pendente</p>
                <p className="text-xl font-bold text-foreground" data-testid="text-earnings-pending">
                  {formatCurrency(stats.pendingEarnings)}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-withdrawn">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-blue-100 dark:bg-blue-900/30">
                    <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-1">Sacado</p>
                <p className="text-xl font-bold text-foreground" data-testid="text-earnings-withdrawn">
                  {formatCurrency(Math.max(0, stats.totalEarnings - stats.pendingEarnings))}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-month">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-green-100 dark:bg-green-900/30">
                    <TrendingUp className="w-4 h-4 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-1">Este M&ecirc;s</p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400" data-testid="text-earnings-month">
                  {formatCurrency(stats.thisMonthEarnings)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{stats.thisMonthJobs} trabalhos</p>
              </CardContent>
            </Card>
          </div>

          <Card data-testid="card-commission-info">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                Informa&ccedil;&otilde;es de Comiss&atilde;o
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-primary/5 rounded-md border border-primary/20">
                  <span className="text-sm text-muted-foreground">Parte do Motorista</span>
                  <span className="text-sm font-semibold text-primary" data-testid="text-driver-share">80%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                  <span className="text-sm text-muted-foreground">Taxa da Plataforma</span>
                  <span className="text-sm font-bold text-foreground" data-testid="text-platform-fee">20%</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Voc&ecirc; recebe 80% de cada trabalho conclu&iacute;do. A plataforma retém 20% como taxa de servi&ccedil;o.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Link href="/driver/earnings">
              <Button variant="outline" data-testid="button-view-full-earnings">
                <Wallet className="w-4 h-4 mr-2" />
                Ver Relat&oacute;rio Completo de Ganhos
              </Button>
            </Link>
          </div>
        </TabsContent>

        <TabsContent value="profile" className="space-y-6" data-testid="content-profile">
          <Card data-testid="card-driver-info">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Informa&ccedil;&otilde;es do Motorista
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Nome</p>
                  <p className="text-sm font-semibold" data-testid="text-driver-name">{driverName}</p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Telefone</p>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-driver-phone">
                      {(profile as any)?.phone || (profile as any)?.user?.phone || '-'}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Email</p>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-driver-email">
                      {(profile as any)?.user?.email || '-'}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${profile?.isAvailable ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                    <p className="text-sm font-semibold" data-testid="text-driver-status">
                      {profile?.isAvailable ? t("common.online") : t("common.offline")}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-vehicle-info">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="w-4 h-4 text-primary" />
                Informa&ccedil;&otilde;es do Ve&iacute;culo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Tipo de Ve&iacute;culo</p>
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-vehicle-type">
                      {(profile as any)?.vehicleType || '-'}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Placa</p>
                  <div className="flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-license-plate">
                      {(profile as any)?.licensePlate || '-'}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Cor do Ve&iacute;culo</p>
                  <div className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-vehicle-color">
                      {(profile as any)?.vehicleColor || '-'}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Ano do Ve&iacute;culo</p>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-sm font-semibold" data-testid="text-vehicle-year">
                      {(profile as any)?.vehicleYear || '-'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-verification-status">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Status de Verifica&ccedil;&atilde;o
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-4">
                {profile?.verificationStatus === 'approved' ? (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" data-testid="badge-verification">
                    {t("common.verified")}
                  </Badge>
                ) : profile?.verificationStatus === 'pending' ? (
                  <Badge variant="secondary" data-testid="badge-verification">Em An&aacute;lise</Badge>
                ) : (
                  <Badge variant="secondary" data-testid="badge-verification">
                    {profile?.verificationStatus || 'N\u00e3o Enviado'}
                  </Badge>
                )}
              </div>
              <Link href="/driver/documents">
                <Button variant="outline" size="sm" data-testid="button-manage-documents">
                  <FileText className="w-4 h-4 mr-2" />
                  Gerenciar Documentos
                </Button>
              </Link>
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Link href="/profile">
              <Button variant="outline" data-testid="button-edit-profile">
                <User className="w-4 h-4 mr-2" />
                Editar Perfil Completo
              </Button>
            </Link>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}