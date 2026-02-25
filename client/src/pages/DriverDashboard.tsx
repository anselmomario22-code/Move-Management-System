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
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Briefcase, Clock, CheckCircle, Navigation, MapPin, Loader2,
  FileText, Wallet, Power, Star, TrendingUp, Calendar,
  User, Truck, ShieldCheck, DollarSign, BarChart3, Eye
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
  const [showProofModal, setShowProofModal] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [lastLocation, setLastLocation] = useState<{ lat: number; lng: number } | null>(null);
  const locationUpdateInFlight = useRef(false);

  const { data: driverStats } = useQuery<DriverStats>({
    queryKey: ['/api/dashboard/driver-stats'],
  });

  const activeJobs = moves?.filter(m => ['accepted', 'in_progress'].includes(m.status)) || [];
  const completedJobs = moves?.filter(m => m.status === 'completed') || [];
  const cancelledJobs = moves?.filter(m => m.status === 'cancelled') || [];
  const historyJobs = moves?.filter(m => ['completed', 'cancelled'].includes(m.status)) || [];
  const inProgressJob = activeJobs.find(m => m.status === 'in_progress');
  const inProgressJobIdRef = useRef<number | null>(null);
  inProgressJobIdRef.current = inProgressJob?.id ?? null;

  const driverName = profile
    ? `${(profile as any).user?.firstName || ''} ${(profile as any).user?.lastName || ''}`.trim() || t("driver.dashboard")
    : t("driver.dashboard");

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
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-24 bg-muted rounded-md" />)}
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
        stars.push(<Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />);
      } else if (i === fullStars && hasHalf) {
        stars.push(<Star key={i} className="w-3.5 h-3.5 fill-amber-400/50 text-amber-400" />);
      } else {
        stars.push(<Star key={i} className="w-3.5 h-3.5 text-muted-foreground/30" />);
      }
    }
    return stars;
  };

  const recentCompleted = completedJobs.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <RoleSwitchBanner currentRole="driver" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground" data-testid="text-page-title">
            {driverName}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm" data-testid="text-page-subtitle">{t("driver.manageJobs")}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-md">
            <Power className={`w-4 h-4 ${profile?.isAvailable ? 'text-green-500' : 'text-muted-foreground'}`} />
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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card data-testid="card-total-earnings">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-green-500" />
              <span className="text-xs text-muted-foreground font-medium">Total Earnings</span>
            </div>
            <p className="text-lg font-bold text-foreground" data-testid="text-total-earnings">
              {formatCurrency(stats.totalEarnings)}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-pending-earnings">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <span className="text-xs text-muted-foreground font-medium">Pending</span>
            </div>
            <p className="text-lg font-bold text-foreground" data-testid="text-pending-earnings">
              {formatCurrency(stats.pendingEarnings)}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-completed-jobs">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-muted-foreground font-medium">{t("driver.completedJobs")}</span>
            </div>
            <p className="text-lg font-bold text-foreground" data-testid="text-completed-jobs">
              {stats.completedJobs}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-avg-rating">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-muted-foreground font-medium">Rating</span>
            </div>
            <div className="flex items-center gap-1.5">
              <p className="text-lg font-bold text-foreground" data-testid="text-avg-rating">
                {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '-'}
              </p>
              <div className="flex items-center gap-0.5" data-testid="stars-rating">
                {renderStars(stats.avgRating)}
              </div>
            </div>
            {stats.totalReviews > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">({stats.totalReviews} reviews)</p>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-month-earnings">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-xs text-muted-foreground font-medium">This Month</span>
            </div>
            <p className="text-lg font-bold text-foreground" data-testid="text-month-earnings">
              {formatCurrency(stats.thisMonthEarnings)}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-month-jobs">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-muted-foreground font-medium">Month Jobs</span>
            </div>
            <p className="text-lg font-bold text-foreground" data-testid="text-month-jobs">
              {stats.thisMonthJobs}
            </p>
          </CardContent>
        </Card>
      </div>

      {inProgressJob && (
        <Card className="border-primary/50 bg-primary/5" data-testid="card-live-tracking">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-1">
              <CardTitle className="text-lg flex items-center gap-2">
                <Navigation className="w-5 h-5 text-primary animate-pulse" />
                {t("driver.liveTracking")}
              </CardTitle>
              <Badge className="bg-green-500 text-white">{t("driver.sharingLocation")}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {lastLocation ? (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {lastLocation.lat.toFixed(4)}, {lastLocation.lng.toFixed(4)}
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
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
          <div className="grid sm:grid-cols-3 gap-4">
            <Link href="/driver/documents">
              <Card className="hover-elevate cursor-pointer" data-testid="link-documents">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="bg-primary/10 p-2.5 rounded-md">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{t("driver.documents")}</p>
                    <p className="text-xs text-muted-foreground">{t("driver.kycVerification")}</p>
                  </div>
                  {profile?.verificationStatus === 'approved' && (
                    <Badge className="ml-auto bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">{t("common.verified")}</Badge>
                  )}
                </CardContent>
              </Card>
            </Link>
            <Link href="/driver/earnings">
              <Card className="hover-elevate cursor-pointer" data-testid="link-earnings">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="bg-green-100 dark:bg-green-900/30 p-2.5 rounded-md">
                    <Wallet className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{t("driver.earnings")}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(stats.totalEarnings)} {t("common.total")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Card data-testid="card-overview-completed">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 rounded-md">
                  <CheckCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{t("driver.completedJobs")}</p>
                  <p className="text-xs text-muted-foreground">
                    {stats.completedJobs} {t("common.moves")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {recentCompleted.length > 0 && (
            <div>
              <h3 className="text-base font-semibold mb-3" data-testid="text-recent-completed-title">Recent Completed Jobs</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentCompleted.map((move) => (
                  <MoveCard key={move.id} move={move} isDriverView />
                ))}
              </div>
            </div>
          )}

          <Card data-testid="card-career-stats">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Career Stats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Member Since</p>
                  <p className="text-sm font-semibold" data-testid="text-member-since">
                    {stats.memberSince
                      ? formatDate(stats.memberSince)
                      : '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Total Jobs (Lifetime)</p>
                  <p className="text-sm font-semibold" data-testid="text-total-jobs-lifetime">
                    {stats.totalJobs}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Average Rating</p>
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-semibold">{stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '-'}</p>
                    <div className="flex gap-0.5">{renderStars(stats.avgRating)}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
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
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {historyJobs.map((move) => (
                <MoveCard key={move.id} move={move} isDriverView />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/20 rounded-md">
              <p className="text-muted-foreground" data-testid="text-no-history">{t("driver.noCompletedJobs")}</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="earnings" className="space-y-6" data-testid="content-earnings">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card data-testid="card-earnings-total">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Total Earnings</p>
                <p className="text-xl font-bold text-foreground" data-testid="text-earnings-total">
                  {formatCurrency(stats.totalEarnings)}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-pending">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Pending</p>
                <p className="text-xl font-bold text-amber-600 dark:text-amber-400" data-testid="text-earnings-pending">
                  {formatCurrency(stats.pendingEarnings)}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-withdrawn">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Withdrawn</p>
                <p className="text-xl font-bold text-foreground" data-testid="text-earnings-withdrawn">
                  {formatCurrency(Math.max(0, stats.totalEarnings - stats.pendingEarnings))}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-earnings-month">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">This Month</p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400" data-testid="text-earnings-month">
                  {formatCurrency(stats.thisMonthEarnings)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{stats.thisMonthJobs} jobs</p>
              </CardContent>
            </Card>
          </div>

          <Card data-testid="card-commission-info">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                Commission Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                  <span className="text-sm text-muted-foreground">Driver Share</span>
                  <span className="text-sm font-bold text-green-600 dark:text-green-400" data-testid="text-driver-share">80%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                  <span className="text-sm text-muted-foreground">Platform Fee</span>
                  <span className="text-sm font-bold text-foreground" data-testid="text-platform-fee">20%</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  You receive 80% of each completed job. The platform retains 20% as a service fee.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Link href="/driver/earnings">
              <Button variant="outline" data-testid="button-view-full-earnings">
                <Wallet className="w-4 h-4 mr-2" />
                View Full Earnings Report
              </Button>
            </Link>
          </div>
        </TabsContent>

        <TabsContent value="profile" className="space-y-6" data-testid="content-profile">
          <Card data-testid="card-driver-info">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Driver Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Name</p>
                  <p className="text-sm font-semibold" data-testid="text-driver-name">{driverName}</p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Phone</p>
                  <p className="text-sm font-semibold" data-testid="text-driver-phone">
                    {(profile as any)?.phone || (profile as any)?.user?.phone || '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Email</p>
                  <p className="text-sm font-semibold" data-testid="text-driver-email">
                    {(profile as any)?.user?.email || '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${profile?.isAvailable ? 'bg-green-500' : 'bg-muted-foreground'}`} />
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
                Vehicle Info
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Vehicle Type</p>
                  <p className="text-sm font-semibold" data-testid="text-vehicle-type">
                    {(profile as any)?.vehicleType || '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">License Plate</p>
                  <p className="text-sm font-semibold" data-testid="text-license-plate">
                    {(profile as any)?.licensePlate || '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Vehicle Color</p>
                  <p className="text-sm font-semibold" data-testid="text-vehicle-color">
                    {(profile as any)?.vehicleColor || '-'}
                  </p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Vehicle Year</p>
                  <p className="text-sm font-semibold" data-testid="text-vehicle-year">
                    {(profile as any)?.vehicleYear || '-'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-verification-status">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Verification Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-4">
                {profile?.verificationStatus === 'approved' ? (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" data-testid="badge-verification">
                    {t("common.verified")}
                  </Badge>
                ) : profile?.verificationStatus === 'pending' ? (
                  <Badge variant="secondary" data-testid="badge-verification">Pending Review</Badge>
                ) : (
                  <Badge variant="secondary" data-testid="badge-verification">
                    {profile?.verificationStatus || 'Not Submitted'}
                  </Badge>
                )}
              </div>
              <Link href="/driver/documents">
                <Button variant="outline" size="sm" data-testid="button-manage-documents">
                  <FileText className="w-4 h-4 mr-2" />
                  Manage Documents
                </Button>
              </Link>
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Link href="/profile">
              <Button variant="outline" data-testid="button-edit-profile">
                <User className="w-4 h-4 mr-2" />
                Edit Full Profile
              </Button>
            </Link>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}