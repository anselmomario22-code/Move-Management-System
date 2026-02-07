import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, Navigation, Phone, Clock, Package, CheckCircle, Truck, User } from "lucide-react";
import type { MoveWithDetails } from "@shared/schema";
import { useTranslation } from "@/lib/i18n";

const STATUS_CONFIG = {
  pending: { color: "bg-yellow-500", icon: Clock },
  accepted: { color: "bg-blue-500", icon: User },
  in_progress: { color: "bg-primary", icon: Truck },
  completed: { color: "bg-green-500", icon: CheckCircle },
  cancelled: { color: "bg-destructive", icon: Package },
};

export default function TrackMove() {
  const { t } = useTranslation();
  const [, params] = useRoute("/track/:id");
  const [, setLocation] = useLocation();
  const moveId = params?.id;

  const { data: move, isLoading, refetch } = useQuery<MoveWithDetails>({
    queryKey: [`/api/moves/${moveId}`],
    enabled: !!moveId,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Truck className="w-12 h-12 animate-pulse text-primary mx-auto" />
          <p className="text-muted-foreground">{t("track.loading")}</p>
        </div>
      </div>
    );
  }

  if (!move) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">{t("track.notFound")}</h2>
            <p className="text-muted-foreground mb-4">{t("track.notFoundDesc")}</p>
            <Button onClick={() => setLocation("/dashboard")}>{t("track.backToDashboard")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[move.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
  const StatusIcon = statusConfig.icon;

  const hasDriverLocation = move.driverLat && move.driverLng;
  const locationUpdatedAt = move.driverLocationUpdatedAt 
    ? new Date(move.driverLocationUpdatedAt).toLocaleTimeString() 
    : null;

  return (
    <div className="min-h-screen bg-muted/20 pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Button 
          variant="ghost" 
          className="mb-4 pl-0" 
          onClick={() => setLocation("/dashboard")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("track.back")}
        </Button>

        <h1 className="text-2xl font-bold mb-6">{t("track.title")}</h1>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{t("track.status")}</CardTitle>
                <Badge className={`${statusConfig.color} text-white`} data-testid="badge-status">
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {move.status === 'pending' ? t("track.pending") : move.status === 'accepted' ? t("track.accepted") : move.status === 'in_progress' ? t("track.inProgress") : move.status === 'completed' ? t("track.completed") : t("track.cancelled")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                {['pending', 'accepted', 'in_progress', 'completed'].map((status, i) => {
                  const isActive = ['pending', 'accepted', 'in_progress', 'completed'].indexOf(move.status) >= i;
                  const isCurrent = move.status === status;
                  return (
                    <div key={status} className="flex-1">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          isActive ? 'bg-primary' : 'bg-muted'
                        } ${isCurrent ? 'animate-pulse' : ''}`}
                      />
                      <p className={`text-xs mt-1 text-center ${isActive ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                        {status === 'pending' ? t("track.pending") : status === 'accepted' ? t("track.accepted") : status === 'in_progress' ? t("track.moving") : t("track.completed")}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {move.status !== 'pending' && move.status !== 'cancelled' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-primary" />
                  {t("track.driverLocation")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {hasDriverLocation ? (
                  <div className="space-y-3">
                    <div className="bg-muted/50 rounded-xl p-4 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                      <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                          <Truck className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold">{t("track.driverMoving")}</p>
                          <p className="text-sm text-muted-foreground">
                            {t("track.lastUpdated")}: {locationUpdatedAt}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="p-3 bg-muted/30 rounded-lg">
                        <p className="text-muted-foreground">{t("track.latitude")}</p>
                        <p className="font-mono font-medium" data-testid="text-driver-lat">{move.driverLat?.toFixed(6)}</p>
                      </div>
                      <div className="p-3 bg-muted/30 rounded-lg">
                        <p className="text-muted-foreground">{t("track.longitude")}</p>
                        <p className="font-mono font-medium" data-testid="text-driver-lng">{move.driverLng?.toFixed(6)}</p>
                      </div>
                    </div>

                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => window.open(`https://www.google.com/maps?q=${move.driverLat},${move.driverLng}`, '_blank')}
                      data-testid="button-open-map"
                    >
                      <MapPin className="w-4 h-4 mr-2" />
                      {t("track.openInMaps")}
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Navigation className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>{t("track.waitingLocation")}</p>
                    <p className="text-xs mt-1">{t("track.locationUpdates")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                {t("track.routeDetails")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <div className="w-0.5 h-10 bg-border" />
                  <div className="w-3 h-3 rounded-full bg-primary" />
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium">{t("track.pickup")}</p>
                    <p className="font-medium text-sm">{move.pickupAddress}</p>
                    {move.pickupDetails && (
                      <p className="text-xs text-muted-foreground">{move.pickupDetails}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium">{t("track.dropoff")}</p>
                    <p className="font-medium text-sm">{move.dropoffAddress}</p>
                    {move.dropoffDetails && (
                      <p className="text-xs text-muted-foreground">{move.dropoffDetails}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {move.driver && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  {t("track.yourDriver")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    {move.driver.user?.profileImageUrl ? (
                      <img 
                        src={move.driver.user.profileImageUrl} 
                        alt="Driver" 
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-6 h-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">
                      {move.driver.user?.firstName || 'Driver'} {move.driver.user?.lastName || ''}
                    </p>
                    {move.driver.phone && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {move.driver.phone}
                      </p>
                    )}
                  </div>
                  {move.driver.phone && (
                    <Button 
                      size="icon" 
                      variant="outline"
                      onClick={() => window.open(`tel:${move.driver?.phone}`, '_self')}
                      data-testid="button-call-driver"
                    >
                      <Phone className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {move.status === 'completed' && (move.proofPhotoUrl || move.signatureUrl) && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  {t("track.proofOfDelivery")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {move.proofPhotoUrl && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">{t("track.deliveryPhoto")}</p>
                    <img 
                      src={move.proofPhotoUrl} 
                      alt="Proof of delivery" 
                      className="w-full rounded-lg border"
                    />
                  </div>
                )}
                {move.signatureUrl && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">{t("track.customerSignature")}</p>
                    <img 
                      src={move.signatureUrl} 
                      alt="Signature" 
                      className="w-full bg-white rounded-lg border p-2"
                    />
                  </div>
                )}
                {move.deliveryNotes && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{t("track.deliveryNotes")}</p>
                    <p className="text-sm">{move.deliveryNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => refetch()}
            data-testid="button-refresh"
          >
            {t("track.refreshStatus")}
          </Button>
        </div>
      </div>
    </div>
  );
}
