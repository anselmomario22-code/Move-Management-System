import { useMoves, useUpdateMoveStatus } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Briefcase, Clock, CheckCircle } from "lucide-react";

export default function DriverDashboard() {
  const { data: moves, isLoading } = useMoves();
  const updateStatus = useUpdateMoveStatus();
  const { toast } = useToast();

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

  const activeJobs = moves?.filter(m => ['accepted', 'in_progress'].includes(m.status)) || [];
  const completedJobs = moves?.filter(m => m.status === 'completed') || [];

  const handleStatusUpdate = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'accepted' ? 'in_progress' : 'completed';
    updateStatus.mutate({ id, status: nextStatus as any }, {
      onSuccess: () => {
        toast({
          title: "Status Updated",
          description: nextStatus === 'completed' ? "Great job! Move completed." : "Move started. Drive safely!",
        });
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground">My Jobs</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage your active and completed moves</p>
        </div>
        <Link href="/available-jobs">
          <Button data-testid="button-find-jobs">
            <Briefcase className="w-4 h-4 mr-2" />
            Find Jobs
          </Button>
        </Link>
      </div>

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
                  actionLabel={move.status === 'accepted' ? "Start Move" : "Complete Move"}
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
