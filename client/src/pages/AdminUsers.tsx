import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Users,
  Plus,
  Search,
  Loader2,
  Shield,
  ShieldCheck,
  Mail,
  MailCheck,
  MailX,
  Phone,
  Calendar,
  Building2,
  Eye,
  EyeOff,
} from "lucide-react";
import type { ProfileWithUser } from "@shared/schema";

const ADMIN_PERMISSIONS = [
  { value: "shipments", label: "Envios" },
  { value: "pricing", label: "Preços" },
  { value: "countries", label: "Países" },
  { value: "invitations", label: "Convites" },
  { value: "users", label: "Usuários" },
];

export default function AdminUsers() {
  const { toast } = useToast();
  const { data: myProfile } = useProfile();
  const isMaster = myProfile?.adminLevel === 'master';

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [viewProfile, setViewProfile] = useState<ProfileWithUser | null>(null);

  const [newAdmin, setNewAdmin] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    adminLevel: "restricted" as "master" | "restricted",
    adminPermissions: [] as string[],
  });
  const [showPassword, setShowPassword] = useState(false);

  const { data: profiles, isLoading } = useQuery<ProfileWithUser[]>({
    queryKey: ["/api/admin/profiles"],
  });

  const createAdminMutation = useMutation({
    mutationFn: async (data: typeof newAdmin) => {
      const res = await apiRequest("POST", "/api/admin/create-admin", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/profiles"] });
      toast({ title: "Administrador criado com sucesso" });
      setCreateAdminOpen(false);
      setNewAdmin({ email: "", password: "", firstName: "", lastName: "", adminLevel: "restricted", adminPermissions: [] });
    },
    onError: (error: Error) => {
      toast({ title: "Erro ao criar administrador", description: error.message, variant: "destructive" });
    },
  });

  const filteredProfiles = profiles?.filter((p) => {
    const fullName = `${p.user?.firstName || ""} ${p.user?.lastName || ""}`.toLowerCase();
    const email = (p.user?.email || "").toLowerCase();
    const matchesSearch = search === "" || fullName.includes(search.toLowerCase()) || email.includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || p.role === roleFilter;
    return matchesSearch && matchesRole;
  }) || [];

  const togglePermission = (perm: string) => {
    setNewAdmin(prev => ({
      ...prev,
      adminPermissions: prev.adminPermissions.includes(perm)
        ? prev.adminPermissions.filter(p => p !== perm)
        : [...prev.adminPermissions, perm],
    }));
  };

  const getRoleBadge = (profile: ProfileWithUser) => {
    if (profile.role === 'admin') {
      if (profile.adminLevel === 'master') {
        return <Badge variant="default" data-testid={`badge-role-${profile.id}`}>Admin Master</Badge>;
      }
      return <Badge variant="secondary" data-testid={`badge-role-${profile.id}`}>Admin</Badge>;
    }
    if (profile.role === 'driver') {
      return <Badge variant="outline" data-testid={`badge-role-${profile.id}`}>Motorista</Badge>;
    }
    return <Badge variant="outline" data-testid={`badge-role-${profile.id}`}>Cliente</Badge>;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="page-admin-users">
      <div className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-users-title">
            Usuários
          </h1>
          <p className="text-muted-foreground mt-1">
            Visualize todos os usuários registrados na plataforma
          </p>
        </div>
        {isMaster && (
          <Button onClick={() => setCreateAdminOpen(true)} data-testid="button-create-admin">
            <Plus className="h-4 w-4 mr-2" />
            Novo Administrador
          </Button>
        )}
      </div>

      <div className="flex flex-row flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-users"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[160px]" data-testid="select-role-filter">
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="customer">Clientes</SelectItem>
            <SelectItem value="driver">Motoristas</SelectItem>
            <SelectItem value="admin">Administradores</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filteredProfiles.length > 0 ? (
        <div className="grid gap-3">
          {filteredProfiles.map((profile) => (
            <Card key={profile.id} data-testid={`card-user-${profile.id}`}>
              <CardContent className="p-4">
                <div className="flex flex-row flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={profile.user?.profileImageUrl || undefined} />
                      <AvatarFallback>
                        {profile.user?.firstName?.[0]}{profile.user?.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-foreground" data-testid={`text-user-name-${profile.id}`}>
                        {profile.user?.firstName} {profile.user?.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground" data-testid={`text-user-email-${profile.id}`}>
                        {profile.user?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getRoleBadge(profile)}
                    {profile.user?.emailVerified ? (
                      <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-700" data-testid={`badge-verified-${profile.id}`}>
                        <MailCheck className="h-3 w-3 mr-1" />
                        Verificado
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700" data-testid={`badge-unverified-${profile.id}`}>
                        <MailX className="h-3 w-3 mr-1" />
                        Não verificado
                      </Badge>
                    )}
                    {profile.accountType === 'company' && (
                      <Badge variant="outline" data-testid={`badge-company-${profile.id}`}>
                        <Building2 className="h-3 w-3 mr-1" />
                        Empresa
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setViewProfile(profile)}
                      data-testid={`button-view-user-${profile.id}`}
                    >
                      Ver detalhes
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-muted-foreground">
              Nenhum usuário encontrado.
            </p>
          </CardContent>
        </Card>
      )}

      <p className="text-sm text-muted-foreground">
        Total: {filteredProfiles.length} usuário(s)
      </p>

      <Dialog open={!!viewProfile} onOpenChange={(open) => { if (!open) setViewProfile(null); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-user-details">
          <DialogHeader>
            <DialogTitle>Detalhes do Usuário</DialogTitle>
            <DialogDescription>Informações completas do usuário selecionado</DialogDescription>
          </DialogHeader>
          {viewProfile && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={viewProfile.user?.profileImageUrl || undefined} />
                  <AvatarFallback className="text-lg">
                    {viewProfile.user?.firstName?.[0]}{viewProfile.user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-lg font-semibold">{viewProfile.user?.firstName} {viewProfile.user?.lastName}</p>
                  {getRoleBadge(viewProfile)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{viewProfile.user?.email || "—"}</span>
                  {viewProfile.user?.emailVerified ? (
                    <MailCheck className="h-4 w-4 text-green-500" />
                  ) : (
                    <MailX className="h-4 w-4 text-amber-500" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{viewProfile.phone || "—"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>{viewProfile.accountType === 'company' ? 'Pessoa Jurídica' : 'Pessoa Física'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Envios: {viewProfile.totalMoves || 0}</span>
                </div>
              </div>

              {viewProfile.accountType === 'company' && (
                <div className="border-t pt-3 space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Dados da Empresa
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">Razão Social:</span> {viewProfile.companyName || "—"}</div>
                    <div><span className="text-muted-foreground">CNPJ:</span> {viewProfile.cnpj || "—"}</div>
                    <div><span className="text-muted-foreground">Nome Fantasia:</span> {viewProfile.tradingName || "—"}</div>
                    <div><span className="text-muted-foreground">Inscrição Estadual:</span> {viewProfile.stateRegistration || "—"}</div>
                  </div>
                </div>
              )}

              {viewProfile.bio && (
                <div className="border-t pt-3">
                  <p className="text-sm text-muted-foreground">{viewProfile.bio}</p>
                </div>
              )}

              {viewProfile.role === 'admin' && (
                <div className="border-t pt-3 space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Informações de Admin
                  </h4>
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-muted-foreground">Nível: </span>
                      {viewProfile.adminLevel === 'master' ? 'Admin Master' : 'Admin Restrito'}
                    </div>
                    {viewProfile.adminLevel === 'restricted' && viewProfile.adminPermissions && (viewProfile.adminPermissions as string[]).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-muted-foreground">Permissões: </span>
                        {(viewProfile.adminPermissions as string[]).map(p => (
                          <Badge key={p} variant="outline">{ADMIN_PERMISSIONS.find(ap => ap.value === p)?.label || p}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={createAdminOpen} onOpenChange={setCreateAdminOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-create-admin">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Criar Novo Administrador
            </DialogTitle>
            <DialogDescription>Preencha os dados do novo administrador</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input
                  placeholder="Nome"
                  value={newAdmin.firstName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, firstName: e.target.value })}
                  data-testid="input-admin-firstname"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Sobrenome</Label>
                <Input
                  placeholder="Sobrenome"
                  value={newAdmin.lastName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, lastName: e.target.value })}
                  data-testid="input-admin-lastname"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="admin@maav.com"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                data-testid="input-new-admin-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Senha</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Senha (mínimo 6 caracteres)"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="pr-10"
                  data-testid="input-new-admin-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Nível de Acesso</Label>
              <Select
                value={newAdmin.adminLevel}
                onValueChange={(v) => setNewAdmin({ ...newAdmin, adminLevel: v as "master" | "restricted" })}
              >
                <SelectTrigger data-testid="select-admin-level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="master">Admin Master - Acesso total</SelectItem>
                  <SelectItem value="restricted">Admin Restrito - Permissões limitadas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {newAdmin.adminLevel === 'restricted' && (
              <div className="space-y-2">
                <Label>Permissões</Label>
                <div className="flex flex-wrap gap-2">
                  {ADMIN_PERMISSIONS.map((perm) => (
                    <Badge
                      key={perm.value}
                      variant={newAdmin.adminPermissions.includes(perm.value) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => togglePermission(perm.value)}
                      data-testid={`badge-perm-${perm.value}`}
                    >
                      {perm.label}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Clique para selecionar/deselecionar permissões</p>
              </div>
            )}
            <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateAdminOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={() => createAdminMutation.mutate(newAdmin)}
                disabled={createAdminMutation.isPending || !newAdmin.email || !newAdmin.password || !newAdmin.firstName || !newAdmin.lastName}
                data-testid="button-submit-create-admin"
              >
                {createAdminMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Criar Administrador
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
