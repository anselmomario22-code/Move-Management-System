import { useMoves, useAcceptMove } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function AvailableJobs() {
  const { data: moves, isLoading } = useMoves({ status: 'open' });
  const acceptMove = useAcceptMove();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleAccept = (id: number) => {
    acceptMove.mutate(id, {
      onSuccess: () => {
        toast({
          title: "Job Accepted!",
          description: "This move has been added to your schedule.",
        });
        setLocation("/driver-dashboard");
      }
    });
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Available Jobs</h1>
        <p className="text-muted-foreground mt-1">Browse and accept open moving requests.</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {moves?.map((move) => (
          <MoveCard 
            key={move.id} 
            move={move} 
            isDriverView
            onAction={handleAccept}
            actionLabel="Accept Job"
            actionVariant="default"
          />
        ))}
        {moves?.length === 0 && (
          <div className="col-span-full py-16 text-center text-muted-foreground">
            No open jobs available right now. Check back later!
          </div>
        )}
      </div>
    </div>
  );
}
