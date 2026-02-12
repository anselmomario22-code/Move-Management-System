import { useState, useEffect } from "react";
import { useAvailableJobs, useAcceptMove } from "@/hooks/use-moves";
import { useProfile } from "@/hooks/use-profiles";
import { MoveCard } from "@/components/MoveCard";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Briefcase, RefreshCw, AlertCircle, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { useTranslation } from "@/lib/i18n";

export default function AvailableJobs() {
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<"loading" | "granted" | "denied" | "unavailable">("loading");
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { t } = useTranslation();

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus("unavailable");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDriverLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocationStatus("granted");
      },
      () => {
        setLocationStatus("denied");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const { data: availableJobs, isLoading, refetch } = useAvailableJobs(driverLocation);
  const acceptMove = useAcceptMove();
  const { toast } = useToast();
  const [, setNav] = useLocation();

  const isActingAsDriver = profile?.role === 'driver' || 
    (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');

  if (!profileLoading && profile && !isActingAsDriver) {
    const effectiveRole = profile.activeRole || profile.role;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">{t("driver.driverAccessOnly")}</h2>
            <p className="text-muted-foreground mb-4">
              {t("driver.driverAccessDesc")}
            </p>
            <Link href={effectiveRole === 'customer' ? '/dashboard' : '/'}>
              <Button data-testid="button-go-back">{t("driver.goToDashboard")}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleAccept = (id: number) => {
    acceptMove.mutate(id, {
      onSuccess: () => {
        toast({
          title: t("driver.jobAccepted"),
          description: t("driver.jobAddedSchedule"),
        });
        setNav("/driver");
      },
      onError: (error: Error) => {
        const message = error.message || "";
        let description = t("driver.jobTakenByAnother");
        if (message.includes("Only drivers")) {
          description = t("driver.onlyDriversCanAccept");
        } else if (message.includes("already")) {
          description = t("driver.alreadyTaken");
        }
        toast({
          title: t("driver.failedToAccept"),
          description,
          variant: "destructive"
        });
      }
    });
  };

  if (isLoading || profileLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-64 bg-muted rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const jobs = availableJobs || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground" data-testid="text-page-title">{t("driver.availableJobs")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("driver.filteredByVehicle")}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {locationStatus === "granted" && (
            <Badge className="bg-green-100 text-green-700 gap-1" data-testid="badge-location-active">
              <MapPin className="w-3 h-3" />
              {t("driver.locationActive")}
            </Badge>
          )}
          {locationStatus === "denied" && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 gap-1" data-testid="badge-location-denied">
              <MapPin className="w-3 h-3" />
              {t("driver.locationDenied")}
            </Badge>
          )}
          {locationStatus === "loading" && (
            <Badge variant="outline" className="gap-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              {t("driver.gettingLocation")}
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} data-testid="button-refresh">
            <RefreshCw className="w-4 h-4 mr-2" />
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      {locationStatus === "denied" && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">{t("driver.locationPermissionNeeded")}</p>
              <p className="text-xs text-muted-foreground mt-1">{t("driver.locationPermissionDesc")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {jobs.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {jobs.map((move: any) => (
            <MoveCard 
              key={move.id} 
              move={move} 
              isDriverView
              onAction={() => handleAccept(move.id)}
              actionLabel={t("driver.acceptJob")}
              actionVariant="default"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-3xl text-center">
          <div className="bg-muted p-4 rounded-full mb-4">
            <Briefcase className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold text-foreground">{t("driver.noJobsAvailable")}</h3>
          <p className="text-muted-foreground max-w-sm mt-2">{t("driver.noCompatibleJobs")}</p>
        </div>
      )}
    </div>
  );
}
