import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Smartphone, Banknote, CheckCircle2, Copy, Loader2, QrCode } from "lucide-react";
import type { MoveWithDetails } from "@shared/schema";

interface PaymentDialogProps {
  move: MoveWithDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PaymentMethod = "pix" | "card" | "cash";

export function PaymentDialog({ move, open, onOpenChange }: PaymentDialogProps) {
  const { toast } = useToast();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [step, setStep] = useState<"select" | "processing" | "success">("select");

  const { data: paymentStatus } = useQuery({
    queryKey: ["/api/moves", move.id, "payment"],
    queryFn: () => fetch(`/api/moves/${move.id}/payment`, { credentials: "include" }).then(r => r.json()),
    enabled: open,
  });

  const payMutation = useMutation({
    mutationFn: (method: PaymentMethod) =>
      apiRequest("POST", `/api/moves/${move.id}/pay`, { method }),
    onSuccess: async (response: any) => {
      const data = await response.json();
      setPaymentId(data.payment.id);

      if (selectedMethod === "cash") {
        setStep("success");
        queryClient.invalidateQueries({ queryKey: ["/api/moves"] });
        queryClient.invalidateQueries({ queryKey: ["/api/moves", move.id, "payment"] });
        toast({ title: "Payment recorded", description: "Cash payment has been registered." });
        return;
      }

      if (selectedMethod === "pix" && data.pixCode) {
        setPixCode(data.pixCode);
        setStep("processing");
        return;
      }

      if (selectedMethod === "card") {
        setStep("processing");
        return;
      }
    },
    onError: (error: any) => {
      toast({
        title: "Payment failed",
        description: error.message || "Could not process payment. Try again.",
        variant: "destructive",
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/payments/${id}/confirm`),
    onSuccess: () => {
      setStep("success");
      queryClient.invalidateQueries({ queryKey: ["/api/moves"] });
      queryClient.invalidateQueries({ queryKey: ["/api/moves", move.id, "payment"] });
      toast({ title: "Payment confirmed", description: "Your payment has been completed successfully." });
    },
    onError: (error: any) => {
      toast({
        title: "Confirmation failed",
        description: error.message || "Could not confirm payment.",
        variant: "destructive",
      });
    },
  });

  const handleSelectMethod = (method: PaymentMethod) => {
    setSelectedMethod(method);
  };

  const handlePay = () => {
    if (!selectedMethod) return;
    payMutation.mutate(selectedMethod);
  };

  const handleCopyPix = () => {
    if (pixCode) {
      navigator.clipboard.writeText(pixCode);
      toast({ title: "Copied", description: "Pix code copied to clipboard." });
    }
  };

  const handleClose = () => {
    setStep("select");
    setSelectedMethod(null);
    setPixCode(null);
    setPaymentId(null);
    onOpenChange(false);
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: move.currency || "BRL",
    }).format(cents / 100);
  };

  const isAlreadyPaid = move.paymentStatus === "completed" || paymentStatus?.paymentStatus === "completed";

  const methods = [
    {
      id: "pix" as const,
      label: "Pix",
      description: "Instant transfer",
      icon: QrCode,
    },
    {
      id: "card" as const,
      label: "Credit Card",
      description: "Visa, Mastercard",
      icon: CreditCard,
    },
    {
      id: "cash" as const,
      label: "Cash",
      description: "Pay the driver",
      icon: Banknote,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" data-testid="payment-dialog">
        <DialogHeader>
          <DialogTitle className="text-xl font-display" data-testid="text-payment-title">
            {isAlreadyPaid ? "Payment Complete" : step === "success" ? "Payment Complete" : "Pay for Move"}
          </DialogTitle>
          <DialogDescription data-testid="text-payment-description">
            {isAlreadyPaid
              ? "This move has already been paid."
              : step === "select"
                ? "Choose your preferred payment method"
                : step === "processing"
                  ? "Complete your payment"
                  : "Thank you for your payment"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md" data-testid="text-payment-amount">
            <span className="text-sm text-muted-foreground">Total Amount</span>
            <span className="text-xl font-bold text-foreground">{formatCurrency(move.price)}</span>
          </div>

          {isAlreadyPaid ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
              <p className="text-lg font-semibold text-foreground" data-testid="text-payment-already-paid">
                Payment confirmed
              </p>
              <Badge variant="secondary" data-testid="badge-payment-method">
                {move.paymentMethod ? move.paymentMethod.toUpperCase() : "Paid"}
              </Badge>
            </div>
          ) : step === "select" ? (
            <>
              <div className="grid gap-2">
                {methods.map((method) => (
                  <Card
                    key={method.id}
                    className={`cursor-pointer transition-all ${
                      selectedMethod === method.id
                        ? "ring-2 ring-primary"
                        : "hover-elevate"
                    }`}
                    onClick={() => handleSelectMethod(method.id)}
                    data-testid={`button-payment-method-${method.id}`}
                  >
                    <CardContent className="flex items-center gap-3 p-3">
                      <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
                        selectedMethod === method.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}>
                        <method.icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{method.label}</p>
                        <p className="text-xs text-muted-foreground">{method.description}</p>
                      </div>
                      {selectedMethod === method.id && (
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Button
                className="w-full font-semibold"
                disabled={!selectedMethod || payMutation.isPending}
                onClick={handlePay}
                data-testid="button-submit-payment"
              >
                {payMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  `Pay ${formatCurrency(move.price)}`
                )}
              </Button>
            </>
          ) : step === "processing" ? (
            <div className="space-y-4">
              {selectedMethod === "pix" && pixCode ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-primary" />
                    <span className="font-medium text-foreground">Pix Payment</span>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-md">
                    <p className="text-xs text-muted-foreground mb-1">Copy this code to your banking app:</p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs break-all flex-1 text-foreground" data-testid="text-pix-code">
                        {pixCode.substring(0, 60)}...
                      </code>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={handleCopyPix}
                        data-testid="button-copy-pix"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    Demo Mode: Click confirm to simulate payment completion
                  </p>
                </div>
              ) : selectedMethod === "card" ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <span className="font-medium text-foreground">Card Payment</span>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-md text-center">
                    <p className="text-sm text-muted-foreground">
                      Demo Mode: Click confirm to simulate card charge
                    </p>
                  </div>
                </div>
              ) : null}

              <Button
                className="w-full font-semibold"
                disabled={!paymentId || confirmMutation.isPending}
                onClick={() => paymentId && confirmMutation.mutate(paymentId)}
                data-testid="button-confirm-payment"
              >
                {confirmMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Payment"
                )}
              </Button>
            </div>
          ) : step === "success" ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
              <p className="text-lg font-semibold text-foreground" data-testid="text-payment-success">
                Payment Successful
              </p>
              <p className="text-sm text-muted-foreground text-center">
                Your payment of {formatCurrency(move.price)} has been confirmed.
              </p>
              <Button variant="outline" onClick={handleClose} data-testid="button-close-payment">
                Close
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
