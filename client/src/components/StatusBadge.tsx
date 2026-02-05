import { cn } from "@/lib/utils";

type Status = "open" | "accepted" | "in_progress" | "completed" | "cancelled";

const styles: Record<Status, string> = {
  open: "bg-green-100 text-green-700 border-green-200",
  accepted: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-orange-100 text-orange-700 border-orange-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const labels: Record<Status, string> = {
  open: "Open for Bids",
  accepted: "Driver Assigned",
  in_progress: "In Transit",
  completed: "Delivered",
  cancelled: "Cancelled",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const safeStatus = (status as Status) in styles ? (status as Status) : "open";
  
  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
      styles[safeStatus],
      className
    )}>
      {labels[safeStatus]}
    </span>
  );
}
