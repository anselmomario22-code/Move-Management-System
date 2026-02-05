import { useMoves } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Button } from "@/components/ui/button";
import { Plus, PackageOpen } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CustomerDashboard() {
  const { data: moves, isLoading } = useMoves({ role: 'customer' });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded-lg" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-muted rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const activeMoves = moves?.filter(m => ['pending', 'accepted', 'in_progress'].includes(m.status));
  const pastMoves = moves?.filter(m => ['completed', 'cancelled'].includes(m.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Moves</h1>
          <p className="text-muted-foreground mt-1">Manage your active and past relocations.</p>
        </div>
        <Link href="/book">
          <Button size="lg" className="shadow-lg shadow-primary/25 hover:shadow-xl transition-all">
            <Plus className="w-5 h-5 mr-2" />
            Book a Move
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="active" className="rounded-lg">Active Moves</TabsTrigger>
          <TabsTrigger value="past" className="rounded-lg">Past History</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          {activeMoves && activeMoves.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeMoves.map((move) => (
                <MoveCard key={move.id} move={move} showTrack />
              ))}
            </div>
          ) : (
            <EmptyState 
              title="No active moves" 
              description="Ready to plan your next move? Get started now."
            />
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-6">
          {pastMoves && pastMoves.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastMoves.map((move) => (
                <MoveCard key={move.id} move={move} />
              ))}
            </div>
          ) : (
            <EmptyState 
              title="No past moves" 
              description="Your completed move history will appear here."
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ title, description }: { title: string, description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-3xl text-center">
      <div className="bg-muted p-4 rounded-full mb-4">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-bold text-foreground">{title}</h3>
      <p className="text-muted-foreground max-w-sm mt-2 mb-6">{description}</p>
      <Link href="/book">
        <Button variant="outline">Book a Move</Button>
      </Link>
    </div>
  );
}
