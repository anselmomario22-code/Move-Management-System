import { useMoves, useAcceptMove } from "@/hooks/use-moves";
import { useProfile } from "@/hooks/use-profiles";
import { MoveCard } from "@/components/MoveCard";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Briefcase, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

export default function AvailableJobs() {
  const { data: moves, isLoading, refetch } = useMoves();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const acceptMove = useAcceptMove();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Check if acting as driver
  const isActingAsDriver = profile?.role === 'driver' || 
    (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');

  // Redirect non-drivers
  if (!profileLoading && profile && !isActingAsDriver) {
    const effectiveRole = profile.activeRole || profile.role;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Driver Access Only</h2>
            <p className="text-muted-foreground mb-4">
              This page is only available for drivers. You are currently in {effectiveRole} mode.
            </p>
            <Link href={effectiveRole === 'customer' ? '/dashboard' : '/'}>
              <Button data-testid="button-go-back">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Filter only pending jobs that aren't assigned
  const pendingJobs = moves?.filter(m => m.status === 'pending');

  const handleAccept = (id: number) => {
    acceptMove.mutate(id, {
      onSuccess: () => {
        toast({
          title: "Job Accepted!",
          description: "This move has been added to your schedule.",
        });
        setLocation("/driver");
      },
      onError: (error: Error) => {
        const message = error.message || "";
        let description = "Could not accept this job. It may have been taken by another driver.";
        if (message.includes("Only drivers")) {
          description = "Only verified drivers can accept jobs. Please switch to a driver account.";
        } else if (message.includes("already")) {
          description = "This job has already been taken by another driver.";
        }
        toast({
          title: "Failed to Accept",
          description,
          variant: "destructive"
        });
      }
    });
  };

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground">Available Jobs</h1>
          <p className="text-muted-foreground mt-1 text-sm">Accept jobs to start earning</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} data-testid="button-refresh">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {pendingJobs && pendingJobs.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {pendingJobs.map((move) => (
            <MoveCard 
              key={move.id} 
              move={move} 
              isDriverView
              onAction={() => handleAccept(move.id)}
              actionLabel="Accept Job"
              actionVariant="default"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-3xl text-center">
          <div className="bg-muted p-4 rounded-full mb-4">
            <Briefcase className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold text-foreground">No jobs available</h3>
          <p className="text-muted-foreground max-w-sm mt-2">Check back soon for new moving requests</p>
        </div>
      )}
    </div>
  );
}
