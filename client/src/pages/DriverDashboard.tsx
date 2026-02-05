import { useMoves, useUpdateMoveStatus } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function DriverDashboard() {
  const { data: moves, isLoading } = useMoves({ role: 'driver' });
  const updateStatus = useUpdateMoveStatus();
  const { toast } = useToast();

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading jobs...</div>;
  }

  const myJobs = moves?.filter(m => ['accepted', 'in_progress', 'completed'].includes(m.status));

  const handleStatusUpdate = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'accepted' ? 'in_progress' : 'completed';
    updateStatus.mutate({ id, status: nextStatus }, {
      onSuccess: () => {
        toast({
          title: "Status Updated",
          description: `Job marked as ${nextStatus.replace('_', ' ')}`,
        });
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">My Jobs</h1>
        <p className="text-muted-foreground mt-1">Manage your active assignments and history.</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {myJobs && myJobs.length > 0 ? (
          myJobs.map((move) => (
            <MoveCard 
              key={move.id} 
              move={move} 
              isDriverView
              onAction={
                move.status === 'accepted' || move.status === 'in_progress' 
                  ? () => handleStatusUpdate(move.id, move.status)
                  : undefined
              }
              actionLabel={
                move.status === 'accepted' ? "Start Move" :
                move.status === 'in_progress' ? "Complete Move" : undefined
              }
              actionVariant={move.status === 'in_progress' ? "default" : "secondary"}
            />
          ))
        ) : (
          <div className="col-span-full text-center py-12 bg-muted/20 rounded-xl">
            <p className="text-muted-foreground">You haven't accepted any jobs yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
