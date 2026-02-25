import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/date-format";
import { Mail, Plus, Trash2, Loader2, UserPlus, Clock, CheckCircle, XCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useTranslation } from "@/lib/i18n";

interface Invitation {
  id: number;
  email: string;
  role: string;
  status: string;
  invitedByUserId: string | null;
  createdAt: string;
}

const statusConfig: Record<string, { icon: typeof Clock; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { icon: Clock, variant: "outline" },
  accepted: { icon: CheckCircle, variant: "default" },
  revoked: { icon: XCircle, variant: "destructive" },
};

export default function AdminInvitations() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("customer");

  const { data: invitations, isLoading } = useQuery<Invitation[]>({
    queryKey: ["/api/admin/invitations"],
  });

  const createInvitation = useMutation({
    mutationFn: async (data: { email: string; role: string }) => {
      return apiRequest("POST", "/api/admin/invitations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/invitations"] });
      setEmail("");
      toast({
        title: t("adminInvitations.sent"),
        description: `${t("adminInvitations.sentTo")} ${email}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: t("adminInvitations.couldNotSend"),
        description: error.message || t("common.tryAgain"),
        variant: "destructive",
      });
    },
  });

  const deleteInvitation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin/invitations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/invitations"] });
      toast({ title: t("adminInvitations.removed") });
    },
  });

  const revokeInvitation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("PATCH", `/api/admin/invitations/${id}`, { status: "revoked" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/invitations"] });
      toast({ title: t("adminInvitations.invitationRevoked") });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast({
        title: t("adminInvitations.invalidEmail"),
        description: t("adminInvitations.enterValidEmail"),
        variant: "destructive",
      });
      return;
    }
    createInvitation.mutate({ email: email.trim(), role });
  };

  const pendingCount = invitations?.filter(i => i.status === "pending").length || 0;
  const acceptedCount = invitations?.filter(i => i.status === "accepted").length || 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">{t("adminInvitations.title")}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {t("adminInvitations.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-invitations">{invitations?.length || 0}</p>
              <p className="text-xs text-muted-foreground">{t("adminInvitations.totalInvitations")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-pending-invitations">{pendingCount}</p>
              <p className="text-xs text-muted-foreground">{t("adminInvitations.pending")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-accepted-invitations">{acceptedCount}</p>
              <p className="text-xs text-muted-foreground">{t("adminInvitations.accepted")}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            {t("adminInvitations.sendNew")}
          </CardTitle>
          <CardDescription>
            {t("adminInvitations.sendNewDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-end gap-3">
            <div className="flex-1 space-y-2 w-full">
              <Label htmlFor="invite-email">{t("adminInvitations.emailAddress")}</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-invite-email"
              />
            </div>
            <div className="space-y-2 w-full sm:w-40">
              <Label htmlFor="invite-role">{t("adminInvitations.role")}</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger data-testid="select-invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">{t("adminInvitations.customer")}</SelectItem>
                  <SelectItem value="driver">{t("adminInvitations.driver")}</SelectItem>
                  <SelectItem value="admin">{t("adminInvitations.admin")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="submit"
              disabled={createInvitation.isPending || !email.trim()}
              data-testid="button-send-invitation"
            >
              {createInvitation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              {t("adminInvitations.invite")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("adminInvitations.allInvitations")}</CardTitle>
          <CardDescription>
            {t("adminInvitations.manageInvitations")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !invitations?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <Mail className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>{t("adminInvitations.noInvitations")}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {invitations.map((inv) => {
                const config = statusConfig[inv.status] || statusConfig.pending;
                const StatusIcon = config.icon;
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 p-3 border rounded-md flex-wrap"
                    data-testid={`invitation-row-${inv.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate" data-testid={`text-invite-email-${inv.id}`}>
                          {inv.email}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {inv.role} &middot; {formatDate(inv.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={config.variant} className="text-xs">
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {inv.status === 'pending' ? t("adminInvitations.pending") : inv.status === 'accepted' ? t("adminInvitations.accepted") : t("adminInvitations.revoked")}
                      </Badge>
                      {inv.status === "pending" && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => revokeInvitation.mutate(inv.id)}
                          disabled={revokeInvitation.isPending}
                          data-testid={`button-revoke-${inv.id}`}
                        >
                          <XCircle className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteInvitation.mutate(inv.id)}
                        disabled={deleteInvitation.isPending}
                        data-testid={`button-delete-invitation-${inv.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
