import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useCreateMove } from "@/hooks/use-moves";
import { useProfile } from "@/hooks/use-profiles";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Truck, Box, DollarSign } from "lucide-react";
import { formatDate } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export function CreateMoveDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [date, setDate] = useState<Date>();
  const { data: profile } = useProfile();
  const { mutate: createMove, isPending } = useCreateMove();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    pickupAddress: "",
    dropoffAddress: "",
    itemsDescription: "",
    itemCount: "5",
  });

  const estimatedPrice = 5000 + (parseInt(formData.itemCount || "0") * 1000); // Base $50 + $10 per item (in cents)

  const handleSubmit = () => {
    if (!profile || !date) return;

    createMove({
      customerId: profile.id,
      pickupAddress: formData.pickupAddress,
      dropoffAddress: formData.dropoffAddress,
      date: date.toISOString(), // Changed to ISO string for backend compatibility
      items: [{ name: formData.itemsDescription || "General Items", quantity: parseInt(formData.itemCount) }],
      price: estimatedPrice,
    }, {
      onSuccess: () => {
        setOpen(false);
        setStep(1);
        setFormData({ pickupAddress: "", dropoffAddress: "", itemsDescription: "", itemCount: "5" });
        setDate(undefined);
        toast({ title: "Move Request Posted", description: "Drivers can now see your request." });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="rounded-full shadow-xl shadow-primary/20 text-lg px-8 py-6">
          <Truck className="mr-2 h-5 w-5" /> Book a Move
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display">
            {step === 1 && "Where are we moving?"}
            {step === 2 && "When do you need us?"}
            {step === 3 && "What are we moving?"}
            {step === 4 && "Review & Confirm"}
          </DialogTitle>
        </DialogHeader>

        <div className="py-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Pickup Address</Label>
                <Input 
                  placeholder="123 Old Home St, Apt 4" 
                  value={formData.pickupAddress}
                  onChange={(e) => setFormData({...formData, pickupAddress: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Dropoff Address</Label>
                <Input 
                  placeholder="456 New Beginning Ave" 
                  value={formData.dropoffAddress}
                  onChange={(e) => setFormData({...formData, dropoffAddress: e.target.value})}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex justify-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border shadow-sm"
                disabled={(date) => date < new Date()}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Rough Item Count</Label>
                <Input 
                  type="number" 
                  value={formData.itemCount}
                  onChange={(e) => setFormData({...formData, itemCount: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Textarea 
                  placeholder="e.g. 1 Sofa, 3 Boxes, 1 TV..." 
                  value={formData.itemsDescription}
                  onChange={(e) => setFormData({...formData, itemsDescription: e.target.value})}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="rounded-xl bg-slate-50 p-4 space-y-3 border">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">From</span>
                  <span className="font-medium text-right max-w-[200px] truncate">{formData.pickupAddress}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">To</span>
                  <span className="font-medium text-right max-w-[200px] truncate">{formData.dropoffAddress}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{date ? formatDate(date) : "Not set"}</span>
                </div>
                <div className="pt-2 border-t flex justify-between items-center text-lg font-bold text-primary">
                  <span>Estimated Price</span>
                  <span>${(estimatedPrice / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>
          ) : (
            <div />
          )}
          
          {step < 4 ? (
            <Button onClick={() => setStep(step + 1)} disabled={
              (step === 1 && (!formData.pickupAddress || !formData.dropoffAddress)) ||
              (step === 2 && !date)
            }>
              Next Step
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isPending} className="bg-primary hover:bg-primary/90">
              {isPending ? "Posting..." : "Confirm Booking"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
