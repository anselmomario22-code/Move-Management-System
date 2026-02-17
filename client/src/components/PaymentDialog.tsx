import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/currency";
import { useTranslation } from "@/lib/i18n";
import { CreditCard, Smartphone, Banknote, CheckCircle2, Copy, Loader2, QrCode, FileText } from "lucide-react";
import type { MoveWithDetails } from "@shared/schema";

interface PaymentDialogProps {
  move: MoveWithDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userEmail?: string;
  countryCode?: string;
}

type PaymentMethod = "pix" | "card" | "cash" | "boleto";

export function PaymentDialog({ move, open, onOpenChange, userEmail, countryCode = "BR" }: PaymentDialogProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [boletoData, setBoletoData] = useState<{ barcode?: string; digitableLine?: string; dueDate?: string } | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [step, setStep] = useState<"select" | "processing" | "success">("select");
  const [provider, setProvider] = useState<string>("demo");

  const { data: paymentStatus } = useQuery({
    queryKey: ["/api/moves", move.id, "payment"],
    queryFn: () => fetch(`/api/moves/${move.id}/payment`, { credentials: "include" }).then(r => r.json()),
    enabled: open,
  });

  const { data: availableMethods } = useQuery({
    queryKey: ["/api/payment-methods", countryCode],
    queryFn: () => fetch(`/api/payment-methods/${countryCode}`).then(r => r.json()),
    enabled: open,
  });

  const payMutation = useMutation({
    mutationFn: async (method: PaymentMethod) => {
      const email = userEmail || "";
      return apiRequest("POST", `/api/moves/${move.id}/guest-pay`, { method, email, countryCode });
    },
    onSuccess: async (response: any) => {
      const data = await response.json();
      setPaymentId(data.payment.id);
      setProvider(data.provider || "demo");

      if (selectedMethod === "cash") {
        setStep("success");
        queryClient.invalidateQueries({ queryKey: ["/api/moves"] });
        queryClient.invalidateQueries({ queryKey: ["/api/moves", move.id, "payment"] });
        toast({ title: t("payment.recorded"), description: t("payment.cashRegistered") });
        return;
      }

      if (selectedMethod === "pix" && data.pixCode) {
        setPixCode(data.pixCode);
        setStep("processing");
        return;
      }

      if (selectedMethod === "boleto") {
        setBoletoData({
          barcode: data.boletoBarcode,
          digitableLine: data.boletoDigitableLine,
          dueDate: data.dueDate,
        });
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
        title: t("payment.failed"),
        description: error.message || t("payment.tryAgain"),
        variant: "destructive",
      });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => {
      const email = userEmail || "";
      return apiRequest("POST", `/api/payments/${id}/guest-confirm`, { email });
    },
    onSuccess: () => {
      setStep("success");
      queryClient.invalidateQueries({ queryKey: ["/api/moves"] });
      queryClient.invalidateQueries({ queryKey: ["/api/moves", move.id, "payment"] });
      toast({ title: t("payment.confirmed"), description: t("payment.completedSuccess") });
    },
    onError: (error: any) => {
      toast({
        title: t("payment.confirmFailed"),
        description: error.message || t("payment.confirmError"),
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

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: t("common.copied"), description: `${label} ${t("payment.copiedToClipboard")}` });
  };

  const handleClose = () => {
    setStep("select");
    setSelectedMethod(null);
    setPixCode(null);
    setBoletoData(null);
    setPaymentId(null);
    onOpenChange(false);
  };

  const isAlreadyPaid = move.paymentStatus === "completed" || paymentStatus?.paymentStatus === "completed";

  const isBrazil = countryCode === "BR";
  const allowedMethods = availableMethods?.methods || (isBrazil ? ["pix", "boleto", "card"] : ["card"]);

  const allMethods: { id: PaymentMethod; label: string; description: string; icon: any }[] = [
    { id: "pix", label: "Pix", description: t("payment.pixDesc"), icon: QrCode },
    { id: "boleto", label: "Boleto", description: t("payment.boletoDesc"), icon: FileText },
    { id: "card", label: t("payment.creditCard"), description: t("payment.creditCardDesc"), icon: CreditCard },
    { id: "cash", label: t("payment.cash"), description: t("payment.cashDesc"), icon: Banknote },
  ];

  const methods = allMethods.filter(m => allowedMethods.includes(m.id) || m.id === "cash");

  const isDemo = provider === "demo";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" data-testid="payment-dialog">
        <DialogHeader>
          <DialogTitle className="text-xl font-display" data-testid="text-payment-title">
            {isAlreadyPaid ? t("payment.complete") : step === "success" ? t("payment.complete") : t("payment.payForMove")}
          </DialogTitle>
          <DialogDescription data-testid="text-payment-description">
            {isAlreadyPaid
              ? t("payment.alreadyPaidDesc")
              : step === "select"
                ? t("payment.chooseMethod")
                : step === "processing"
                  ? t("payment.completePayment")
                  : t("payment.thankYou")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md" data-testid="text-payment-amount">
            <span className="text-sm text-muted-foreground">{t("payment.totalAmount")}</span>
            <span className="text-xl font-bold text-foreground">{formatCurrency(move.price)}</span>
          </div>

          {isAlreadyPaid ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
              <p className="text-lg font-semibold text-foreground" data-testid="text-payment-already-paid">
                {t("payment.paymentConfirmed")}
              </p>
              <Badge variant="secondary" data-testid="badge-payment-method">
                {move.paymentMethod ? move.paymentMethod.toUpperCase() : t("payment.paid")}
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
                    {t("payment.processing")}
                  </>
                ) : (
                  `${t("payment.pay")} ${formatCurrency(move.price)}`
                )}
              </Button>
            </>
          ) : step === "processing" ? (
            <div className="space-y-4">
              {selectedMethod === "pix" && pixCode ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-primary" />
                    <span className="font-medium text-foreground">{t("payment.pixPayment")}</span>
                    {isDemo && <Badge variant="secondary">Demo</Badge>}
                  </div>
                  <div className="bg-muted/50 p-3 rounded-md">
                    <p className="text-xs text-muted-foreground mb-1">{t("payment.copyPixCode")}</p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs break-all flex-1 text-foreground" data-testid="text-pix-code">
                        {pixCode.substring(0, 60)}...
                      </code>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleCopyText(pixCode, "Pix")}
                        data-testid="button-copy-pix"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  {isDemo && (
                    <p className="text-xs text-muted-foreground text-center">
                      {t("payment.demoMode")}
                    </p>
                  )}
                </div>
              ) : selectedMethod === "boleto" && boletoData ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    <span className="font-medium text-foreground">{t("payment.boletoPayment")}</span>
                    {isDemo && <Badge variant="secondary">Demo</Badge>}
                  </div>
                  <div className="bg-muted/50 p-3 rounded-md space-y-2">
                    {boletoData.dueDate && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{t("payment.dueDate")}:</span>
                        <span className="text-foreground font-medium">
                          {new Date(boletoData.dueDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    )}
                    {boletoData.digitableLine && (
                      <>
                        <p className="text-xs text-muted-foreground">{t("payment.digitableLine")}:</p>
                        <div className="flex items-center gap-2">
                          <code className="text-xs break-all flex-1 text-foreground" data-testid="text-boleto-line">
                            {boletoData.digitableLine}
                          </code>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleCopyText(boletoData.digitableLine!, "Boleto")}
                            data-testid="button-copy-boleto"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                  {isDemo && (
                    <p className="text-xs text-muted-foreground text-center">
                      {t("payment.demoMode")}
                    </p>
                  )}
                </div>
              ) : selectedMethod === "card" ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <span className="font-medium text-foreground">{t("payment.cardPayment")}</span>
                    {isDemo && <Badge variant="secondary">Demo</Badge>}
                  </div>
                  <div className="bg-muted/50 p-3 rounded-md text-center">
                    <p className="text-sm text-muted-foreground">
                      {isDemo ? t("payment.demoMode") : t("payment.cardProcessing")}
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
                    {t("payment.confirming")}
                  </>
                ) : (
                  t("payment.confirmPayment")
                )}
              </Button>
            </div>
          ) : step === "success" ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
              <p className="text-lg font-semibold text-foreground" data-testid="text-payment-success">
                {t("payment.success")}
              </p>
              <p className="text-sm text-muted-foreground text-center">
                {t("payment.amountConfirmed", { amount: formatCurrency(move.price) })}
              </p>
              <Button variant="outline" onClick={handleClose} data-testid="button-close-payment">
                {t("common.close")}
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
