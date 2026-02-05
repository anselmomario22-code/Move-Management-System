import { useState, useEffect, useCallback, useRef } from "react";
import { useMoves, useUpdateMoveStatus } from "@/hooks/use-moves";
import { useProfile, useToggleAvailability } from "@/hooks/use-profiles";
import { MoveCard } from "@/components/MoveCard";
import { ProofOfDelivery } from "@/components/ProofOfDelivery";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Briefcase, Clock, CheckCircle, Navigation, MapPin, Loader2, FileText, Wallet, Power } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { MoveWithDetails } from "@shared/schema";

export default function DriverDashboard() {
  const { data: moves, isLoading } = useMoves();
  const { data: profile } = useProfile();
  const toggleAvailability = useToggleAvailability();
  const updateStatus = useUpdateMoveStatus();
  const { toast } = useToast();
  const [showProofModal, setShowProofModal] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [lastLocation, setLastLocation] = useState<{ lat: number; lng: number } | null>(null);
  const locationUpdateInFlight = useRef(false);

  const activeJobs = moves?.filter(m => ['accepted', 'in_progress'].includes(m.status)) || [];
  const completedJobs = moves?.filter(m => m.status === 'completed') || [];
  const inProgressJob = activeJobs.find(m => m.status === 'in_progress');
  const inProgressJobIdRef = useRef<number | null>(null);
  inProgressJobIdRef.current = inProgressJob?.id ?? null;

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
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-64 bg-muted rounded-2xl" />)}
          </div>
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
          title: "Move Started",
          description: "Your location is now being shared with the customer.",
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
          title: "Move Completed!",
          description: "Great job! The move has been marked as complete.",
        });
        setShowProofModal(null);
        setIsTracking(false);
        queryClient.invalidateQueries({ queryKey: ['/api/moves'] });
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground">Driver Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage your jobs and earnings</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-xl">
            <Power className={`w-4 h-4 ${profile?.isAvailable ? 'text-green-500' : 'text-muted-foreground'}`} />
            <span className="text-sm font-medium">{profile?.isAvailable ? 'Online' : 'Offline'}</span>
            <Switch
              checked={profile?.isAvailable ?? false}
              onCheckedChange={() => {
                toggleAvailability.mutate(undefined, {
                  onSuccess: (data) => {
                    toast({
                      title: data.isAvailable ? "You're Online!" : "You're Offline",
                      description: data.isAvailable ? "You can now receive job requests." : "You won't receive new job requests.",
                    });
                  },
                  onError: (error) => {
                    toast({
                      title: "Failed to update status",
                      description: error instanceof Error ? error.message : "Please try again.",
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
              Find Jobs
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link href="/driver/documents">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="bg-primary/10 p-2.5 rounded-xl">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm">Documents</p>
                <p className="text-xs text-muted-foreground">KYC & Verification</p>
              </div>
              {profile?.verificationStatus === 'approved' && (
                <Badge className="ml-auto bg-green-100 text-green-700">Verified</Badge>
              )}
            </CardContent>
          </Card>
        </Link>
        <Link href="/driver/earnings">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="bg-green-100 p-2.5 rounded-xl">
                <Wallet className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-semibold text-sm">Earnings</p>
                <p className="text-xs text-muted-foreground">
                  ${((profile?.totalEarnings || 0) / 100).toFixed(2)} total
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Card className="bg-muted/30">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-amber-100 p-2.5 rounded-xl">
              <CheckCircle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="font-semibold text-sm">Completed Jobs</p>
              <p className="text-xs text-muted-foreground">
                {completedJobs.length} moves
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {inProgressJob && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Navigation className="w-5 h-5 text-primary animate-pulse" />
                Live Tracking Active
              </CardTitle>
              <Badge className="bg-green-500 text-white">Sharing Location</Badge>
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
                    Getting location...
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
                Update Now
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
              Cancel
            </Button>
          </div>
        </div>
      )}

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList className="bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="active" className="rounded-lg gap-2">
            <Clock className="w-4 h-4" />
            Active ({activeJobs.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="rounded-lg gap-2">
            <CheckCircle className="w-4 h-4" />
            Completed ({completedJobs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeJobs.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {activeJobs.map((move) => (
                <MoveCard 
                  key={move.id} 
                  move={move} 
                  isDriverView
                  onAction={() => handleStatusUpdate(move.id, move.status)}
                  actionLabel={move.status === 'accepted' ? "Start Move" : "Complete Delivery"}
                  actionVariant={move.status === 'in_progress' ? "default" : "secondary"}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-3xl text-center">
              <div className="bg-muted p-4 rounded-full mb-4">
                <Briefcase className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold text-foreground">No active jobs</h3>
              <p className="text-muted-foreground max-w-sm mt-2 mb-4">Browse available jobs to start earning</p>
              <Link href="/available-jobs">
                <Button variant="outline">Find Jobs</Button>
              </Link>
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedJobs.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {completedJobs.map((move) => (
                <MoveCard key={move.id} move={move} isDriverView />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/20 rounded-xl">
              <p className="text-muted-foreground">No completed jobs yet</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
