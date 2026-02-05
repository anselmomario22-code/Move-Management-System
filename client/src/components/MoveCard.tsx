import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { MapPin, Calendar, Package, ArrowRight, DollarSign } from "lucide-react";
import type { Move, Profile } from "@shared/schema";

interface MoveCardProps {
  move: Move & { customer?: Profile };
  isDriverView?: boolean;
  onAction?: (id: number) => void;
  actionLabel?: string;
  actionVariant?: "default" | "secondary" | "destructive" | "outline";
}

const statusColors = {
  open: "bg-green-100 text-green-700 border-green-200",
  accepted: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-purple-100 text-purple-700 border-purple-200",
  completed: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const statusLabels = {
  open: "Open for Bids",
  accepted: "Accepted",
  in_progress: "In Transit",
  completed: "Delivered",
  cancelled: "Cancelled",
};

export function MoveCard({ move, isDriverView, onAction, actionLabel, actionVariant = "default" }: MoveCardProps) {
  const items = move.items as { name: string; quantity: number }[];
  const itemCount = items?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <Card className="group overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-all duration-300">
      <CardHeader className="p-4 sm:p-6 bg-muted/20 border-b border-border/50 flex flex-row justify-between items-start space-y-0">
        <div className="space-y-1">
          <Badge variant="outline" className={`${statusColors[move.status as keyof typeof statusColors]} capitalize font-semibold`}>
            {statusLabels[move.status as keyof typeof statusLabels]}
          </Badge>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
            <Calendar className="w-4 h-4" />
            {format(new Date(move.date), "PPP p")}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-display font-bold text-primary">
            ${(move.price / 100).toFixed(2)}
          </div>
          <div className="text-xs text-muted-foreground font-medium">Estimated Price</div>
        </div>
      </CardHeader>
      
      <CardContent className="p-4 sm:p-6 space-y-4">
        <div className="grid gap-4 relative">
          {/* Connecting line */}
          <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-border -z-10" />
          
          <div className="flex items-start gap-3">
            <div className="mt-1 w-6 h-6 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Pickup</div>
              <p className="font-medium text-foreground">{move.pickupAddress}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="mt-1 w-6 h-6 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
              <div className="w-2 h-2 rounded-full bg-orange-500" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Dropoff</div>
              <p className="font-medium text-foreground">{move.dropoffAddress}</p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-border/50 flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Package className="w-4 h-4" />
            {itemCount} Items
          </div>
          {isDriverView && (
            <div className="flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-muted-foreground/50" />
              Customer Rating: {move.customer?.rating || "N/A"}★
            </div>
          )}
        </div>
      </CardContent>

      {onAction && actionLabel && (
        <CardFooter className="p-4 sm:p-6 bg-muted/10 border-t border-border/50">
          <Button 
            className="w-full font-semibold shadow-sm hover:shadow-md transition-all" 
            variant={actionVariant}
            onClick={() => onAction(move.id)}
          >
            {actionLabel}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
