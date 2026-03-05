import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useTranslation } from "@/lib/i18n";
import { formatAdminCurrency, initExchangeRates } from "@/lib/currency";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";
import {
  DollarSign,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  Plus,
  Loader2,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  Landmark,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

interface FinancialSummary {
  totalRevenue: number;
  totalWithdrawals: number;
  pendingWithdrawals: number;
  platformBalance: number;
}

interface FinancialTransaction {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string;
  createdAt: string;
}

interface Withdrawal {
  id: number;
  amount: number;
  status: string;
  requestedBy: string;
  createdAt: string;
}

interface BankStatus {
  connected: boolean;
  provider: string;
  lastSync: string | null;
}

export default function AdminFinance() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [txType, setTxType] = useState("deposit");
  const [txAmount, setTxAmount] = useState("");
  const [txCurrency, setTxCurrency] = useState("BRL");
  const [txDescription, setTxDescription] = useState("");
  const [txReference, setTxReference] = useState("");

  const isUltraAdmin = profile?.role === "admin" && (profile as any)?.adminLevel === "ultra";

  useEffect(() => { initExchangeRates(); }, []);

  const { data: summary, isLoading: summaryLoading } = useQuery<FinancialSummary>({
    queryKey: ["/api/ultra/financial/summary"],
    enabled: isUltraAdmin,
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<FinancialTransaction[]>({
    queryKey: ["/api/ultra/financial/transactions"],
    enabled: isUltraAdmin,
  });

  const { data: withdrawals, isLoading: withdrawalsLoading } = useQuery<Withdrawal[]>({
    queryKey: ["/api/ultra/withdrawals"],
    enabled: isUltraAdmin,
  });

  const { data: bankStatus, isLoading: bankStatusLoading } = useQuery<BankStatus>({
    queryKey: ["/api/ultra/bank/status"],
    enabled: isUltraAdmin,
  });

  const createTransactionMutation = useMutation({
    mutationFn: async (data: {
      type: string;
      amount: number;
      currency: string;
      description: string;
      reference: string;
    }) => {
      const res = await apiRequest("POST", "/api/ultra/financial/transactions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ultra/financial/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ultra/financial/summary"] });
      toast({ title: t("ultra.transactionCreated"), description: t("ultra.transactionCreatedDesc") });
      resetForm();
      setCreateDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const withdrawalActionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: "approved" | "rejected" }) => {
      const res = await apiRequest("PATCH", `/api/ultra/withdrawals/${id}`, { status: action });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ultra/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ultra/financial/summary"] });
      toast({ title: t("ultra.withdrawalUpdated"), description: t("ultra.withdrawalUpdatedDesc") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  function resetForm() {
    setTxType("deposit");
    setTxAmount("");
    setTxCurrency("BRL");
    setTxDescription("");
    setTxReference("");
  }

  function handleCreateTransaction(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = parseFloat(txAmount.replace(",", "."));
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({ title: t("common.error"), description: t("ultra.invalidAmount"), variant: "destructive" });
      return;
    }
    createTransactionMutation.mutate({
      type: txType,
      amount: Math.round(amountNum * 100),
      currency: txCurrency,
      description: txDescription,
      reference: txReference,
    });
  }

  function formatDate(dateStr: string) {
    try {
      return format(new Date(dateStr), "dd-MM-yyyy HH:mm");
    } catch {
      return dateStr;
    }
  }

  function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
    switch (status) {
      case "completed":
      case "approved":
        return "default";
      case "pending":
        return "secondary";
      case "rejected":
      case "failed":
        return "destructive";
      default:
        return "outline";
    }
  }

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isUltraAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 space-y-6">
        <div className="text-center space-y-2">
          <Shield className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-access-denied-title">
            {t("ultra.accessDenied")}
          </h1>
          <p className="text-muted-foreground" data-testid="text-access-denied-desc">
            {t("ultra.accessDeniedDesc")}
          </p>
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      title: t("ultra.totalRevenue"),
      value: formatAdminCurrency(summary?.totalRevenue ?? 0),
      icon: DollarSign,
      testId: "kpi-total-revenue",
    },
    {
      title: t("ultra.totalWithdrawals"),
      value: formatAdminCurrency(summary?.totalWithdrawals ?? 0),
      icon: ArrowUpCircle,
      testId: "kpi-total-withdrawals",
    },
    {
      title: t("ultra.pendingWithdrawals"),
      value: formatAdminCurrency(summary?.pendingWithdrawals ?? 0),
      icon: Clock,
      testId: "kpi-pending-withdrawals",
    },
    {
      title: t("ultra.platformBalance"),
      value: formatAdminCurrency(summary?.platformBalance ?? 0),
      icon: Wallet,
      testId: "kpi-platform-balance",
    },
  ];

  const transactionTypes = [
    { value: "deposit", label: t("ultra.typeDeposit") },
    { value: "withdrawal", label: t("ultra.typeWithdrawal") },
    { value: "transfer", label: t("ultra.typeTransfer") },
    { value: "commission", label: t("ultra.typeCommission") },
    { value: "refund", label: t("ultra.typeRefund") },
    { value: "adjustment", label: t("ultra.typeAdjustment") },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <RoleSwitchBanner currentRole="admin" />

      <div>
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-finance-title">
          {t("ultra.financeTitle")}
        </h1>
        <p className="text-muted-foreground mt-1" data-testid="text-finance-desc">
          {t("ultra.financeDesc")}
        </p>
      </div>

      {summaryLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-7 w-20 bg-muted rounded-md animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryCards.map((card) => (
            <Card key={card.testId} data-testid={card.testId}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </CardTitle>
                <card.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{card.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-xl font-semibold text-foreground">{t("ultra.financialTransactions")}</h2>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-transaction">
                <Plus className="h-4 w-4 mr-2" />
                {t("ultra.newTransaction")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("ultra.createTransaction")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateTransaction} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tx-type">{t("ultra.transactionType")}</Label>
                  <Select value={txType} onValueChange={setTxType}>
                    <SelectTrigger data-testid="select-tx-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {transactionTypes.map((tt) => (
                        <SelectItem key={tt.value} value={tt.value} data-testid={`select-item-type-${tt.value}`}>
                          {tt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-amount">{t("ultra.amount")}</Label>
                  <Input
                    id="tx-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={txAmount}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d,]/g, "");
                      const parts = raw.split(",");
                      const formatted = parts.length > 1
                        ? parts[0] + "," + parts[1].slice(0, 2)
                        : raw;
                      setTxAmount(formatted);
                    }}
                    data-testid="input-tx-amount"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-currency">{t("ultra.currency")}</Label>
                  <Select value={txCurrency} onValueChange={setTxCurrency}>
                    <SelectTrigger data-testid="select-tx-currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BRL">BRL</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-description">{t("ultra.description")}</Label>
                  <Input
                    id="tx-description"
                    placeholder={t("ultra.descriptionPlaceholder")}
                    value={txDescription}
                    onChange={(e) => setTxDescription(e.target.value)}
                    data-testid="input-tx-description"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tx-reference">{t("ultra.reference")}</Label>
                  <Input
                    id="tx-reference"
                    placeholder={t("ultra.referencePlaceholder")}
                    value={txReference}
                    onChange={(e) => setTxReference(e.target.value)}
                    data-testid="input-tx-reference"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateDialogOpen(false)}
                    data-testid="button-cancel-transaction"
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={createTransactionMutation.isPending || !txAmount}
                    data-testid="button-submit-transaction"
                  >
                    {createTransactionMutation.isPending && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    {t("common.create")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {transactionsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="h-5 w-full bg-muted rounded-md animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : transactions && transactions.length > 0 ? (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <Card key={tx.id} data-testid={`card-transaction-${tx.id}`}>
                <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-foreground" data-testid={`text-tx-id-${tx.id}`}>
                        #{tx.id}
                      </span>
                      <Badge variant="outline" data-testid={`badge-tx-type-${tx.id}`}>
                        {tx.type}
                      </Badge>
                    </div>
                    <span className="text-sm text-muted-foreground truncate" data-testid={`text-tx-desc-${tx.id}`}>
                      {tx.description || "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-medium text-foreground" data-testid={`text-tx-amount-${tx.id}`}>
                      {formatAdminCurrency(tx.amount)}
                    </span>
                    <Badge variant={getStatusVariant(tx.status)} data-testid={`badge-tx-status-${tx.id}`}>
                      {tx.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground" data-testid={`text-tx-date-${tx.id}`}>
                      {formatDate(tx.createdAt)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-transactions">
              {t("ultra.noTransactions")}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">{t("ultra.withdrawalManagement")}</h2>

        {withdrawalsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="h-5 w-full bg-muted rounded-md animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : withdrawals && withdrawals.length > 0 ? (
          <div className="space-y-3">
            {withdrawals.map((wd) => (
              <Card key={wd.id} data-testid={`card-withdrawal-${wd.id}`}>
                <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-medium text-foreground" data-testid={`text-wd-id-${wd.id}`}>
                      #{wd.id}
                    </span>
                    <span className="text-sm text-muted-foreground" data-testid={`text-wd-requester-${wd.id}`}>
                      {wd.requestedBy}
                    </span>
                    <span className="text-xs text-muted-foreground" data-testid={`text-wd-date-${wd.id}`}>
                      {formatDate(wd.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-medium text-foreground" data-testid={`text-wd-amount-${wd.id}`}>
                      {formatAdminCurrency(wd.amount)}
                    </span>
                    <Badge variant={getStatusVariant(wd.status)} data-testid={`badge-wd-status-${wd.id}`}>
                      {wd.status}
                    </Badge>
                    {wd.status === "pending" && (
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          onClick={() => withdrawalActionMutation.mutate({ id: wd.id, action: "approved" })}
                          disabled={withdrawalActionMutation.isPending}
                          data-testid={`button-approve-wd-${wd.id}`}
                        >
                          <CheckCircle className="h-3.5 w-3.5 mr-1" />
                          {t("ultra.approve")}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => withdrawalActionMutation.mutate({ id: wd.id, action: "rejected" })}
                          disabled={withdrawalActionMutation.isPending}
                          data-testid={`button-reject-wd-${wd.id}`}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />
                          {t("ultra.reject")}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-withdrawals">
              {t("ultra.noWithdrawals")}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">{t("ultra.bankApiIntegration")}</h2>
        <Card data-testid="card-bank-status">
          <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="bg-primary/10 p-3 rounded-md">
                <Landmark className="h-5 w-5 text-primary" />
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <span className="font-medium text-foreground">{t("ultra.bankApiIntegration")}</span>
                <span className="text-sm text-muted-foreground">
                  {t("ultra.bankApiDesc")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {bankStatusLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : bankStatus?.connected ? (
                <Badge variant="default" data-testid="badge-bank-connected">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {t("ultra.connected")}
                </Badge>
              ) : (
                <Badge variant="secondary" data-testid="badge-bank-disconnected">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  {t("ultra.disconnected")}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
