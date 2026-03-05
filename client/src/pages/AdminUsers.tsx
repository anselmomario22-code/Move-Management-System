import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useProfile } from "@/hooks/use-profiles";
import { useTranslation } from "@/lib/i18n";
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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Edit,
  Trash2,
  Save,
  CheckCircle2,
} from "lucide-react";
import { checkPasswordStrength, getPasswordRequirements } from "@/lib/password-validation";
import type { ProfileWithUser } from "@shared/schema";

export default function AdminUsers() {
  const { toast } = useToast();
  const { data: myProfile } = useProfile();
  const { t } = useTranslation();
  const isMaster = myProfile?.adminLevel === 'master' || myProfile?.adminLevel === 'ultra';

  const ADMIN_PERMISSIONS = [
    { value: "shipments", label: t("admin.permShipments") },
    { value: "pricing", label: t("admin.permPricing") },
    { value: "countries", label: t("admin.permCountries") },
    { value: "invitations", label: t("admin.permInvitations") },
    { value: "users", label: t("admin.permUsers") },
  ];

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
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
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ProfileWithUser | null>(null);
  const [editForm, setEditForm] = useState({
    role: "",
    phone: "",
    verificationStatus: "",
    canBeDriver: false,
    bio: "",
  });
  const [deleteUserOpen, setDeleteUserOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<ProfileWithUser | null>(null);
  const [deleteProfileMode, setDeleteProfileMode] = useState<"user" | "profile">("user");
  const [deletingProfileId, setDeletingProfileId] = useState<number | null>(null);

  const { data: profiles, isLoading } = useQuery<ProfileWithUser[]>({
    queryKey: ["/api/admin/profiles"],
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const createAdminMutation = useMutation({
    mutationFn: async (data: typeof newAdmin) => {
      const res = await apiRequest("POST", "/api/admin/create-admin", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/profiles"] });
      toast({ title: t("admin.adminCreated") });
      setCreateAdminOpen(false);
      setNewAdmin({ email: "", password: "", firstName: "", lastName: "", adminLevel: "restricted", adminPermissions: [] });
    },
    onError: (error: Error) => {
      toast({ title: t("admin.adminCreateError"), description: error.message, variant: "destructive" });
    },
  });

  const editUserMutation = useMutation({
    mutationFn: async ({ userId, data }: { userId: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/profiles/${userId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/profiles"] });
      toast({ title: t("admin.userUpdated") || "User updated" });
      setEditUserOpen(false);
      setEditingUser(null);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.updateFailed") || "Update failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async ({ userId, profileId, mode }: { userId: string; profileId?: number; mode: "user" | "profile" }) => {
      const url = mode === "profile" && profileId
        ? `/api/admin/profiles/${userId}?profileId=${profileId}`
        : `/api/admin/profiles/${userId}`;
      const res = await apiRequest("DELETE", url);
      return res.json();
    },
    onSuccess: (_data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/profiles"] });
      toast({ title: deleteProfileMode === "profile" ? (t("role.deleteSuccess") || "Role removed") : (t("admin.userDeleted") || "User deleted") });
      setDeleteUserOpen(false);
      setDeletingUser(null);
      setDeletingProfileId(null);
      setDeleteProfileMode("user");
      setViewProfile(null);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.deleteFailed") || "Delete failed", description: error.message, variant: "destructive" });
    },
  });

  const filteredProfiles = profiles?.filter((p) => {
    const fullName = `${p.user?.firstName || ""} ${p.user?.lastName || ""}`.toLowerCase();
    const email = (p.user?.email || "").toLowerCase();
    const matchesSearch = search === "" || fullName.includes(search.toLowerCase()) || email.includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || p.role === roleFilter;
    const matchesSource = sourceFilter === "all" || (p.registeredFrom || "web_app") === sourceFilter;
    return matchesSearch && matchesRole && matchesSource;
  }) || [];

  const totalCustomers = profiles?.filter(p => p.role === "customer").length || 0;
  const totalDrivers = profiles?.filter(p => p.role === "driver").length || 0;
  const totalAdmins = profiles?.filter(p => p.role === "admin").length || 0;
  const fromWebApp = profiles?.filter(p => (p.registeredFrom || "web_app") === "web_app").length || 0;
  const fromCustomerApp = profiles?.filter(p => p.registeredFrom === "customer_app").length || 0;
  const fromDriverApp = profiles?.filter(p => p.registeredFrom === "driver_app").length || 0;

  const togglePermission = (perm: string) => {
    setNewAdmin(prev => ({
      ...prev,
      adminPermissions: prev.adminPermissions.includes(perm)
        ? prev.adminPermissions.filter(p => p !== perm)
        : [...prev.adminPermissions, perm],
    }));
  };

  function openEditUser(profile: ProfileWithUser) {
    setEditingUser(profile);
    setEditForm({
      role: profile.role || "customer",
      phone: profile.phone || "",
      verificationStatus: profile.verificationStatus || "pending",
      canBeDriver: profile.canBeDriver || false,
      bio: profile.bio || "",
    });
    setEditUserOpen(true);
  }

  function handleEditSave() {
    if (!editingUser) return;
    const data: Record<string, any> = {};
    if (editForm.role !== editingUser.role) data.role = editForm.role;
    if (editForm.phone !== (editingUser.phone || "")) data.phone = editForm.phone;
    if (editForm.verificationStatus !== (editingUser.verificationStatus || "pending")) data.verificationStatus = editForm.verificationStatus;
    if (editForm.canBeDriver !== (editingUser.canBeDriver || false)) data.canBeDriver = editForm.canBeDriver;
    if (editForm.bio !== (editingUser.bio || "")) data.bio = editForm.bio;
    
    if (Object.keys(data).length === 0) {
      setEditUserOpen(false);
      return;
    }
    editUserMutation.mutate({ userId: editingUser.userId, data });
  }

  function openDeleteUser(profile: ProfileWithUser, mode: "user" | "profile" = "user") {
    setDeletingUser(profile);
    setDeleteProfileMode(mode);
    setDeletingProfileId(mode === "profile" ? profile.id : null);
    setDeleteUserOpen(true);
  }

  function handleDeleteUser() {
    if (!deletingUser) return;
    deleteUserMutation.mutate({
      userId: deletingUser.userId,
      profileId: deletingProfileId || undefined,
      mode: deleteProfileMode,
    });
  }

  const getSourceBadge = (profile: ProfileWithUser) => {
    const source = (profile as any).registeredFrom || "web_app";
    const colors: Record<string, string> = {
      web_app: "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700",
      customer_app: "text-teal-600 border-teal-300 dark:text-teal-400 dark:border-teal-700",
      driver_app: "text-orange-600 border-orange-300 dark:text-orange-400 dark:border-orange-700",
    };
    const labels: Record<string, string> = {
      web_app: t("admin.sourceWebApp"),
      customer_app: t("admin.sourceCustomerApp"),
      driver_app: t("admin.sourceDriverApp"),
    };
    return (
      <Badge variant="outline" className={colors[source] || ""} data-testid={`badge-source-${profile.id}`}>
        {labels[source] || source}
      </Badge>
    );
  };

  const getRoleBadge = (profile: ProfileWithUser) => {
    if (profile.role === 'admin') {
      if (profile.adminLevel === 'master') {
        return <Badge variant="default" data-testid={`badge-role-${profile.id}`}>{t("admin.masterLevel")}</Badge>;
      }
      return <Badge variant="secondary" data-testid={`badge-role-${profile.id}`}>Admin</Badge>;
    }
    if (profile.role === 'driver') {
      return <Badge variant="outline" data-testid={`badge-role-${profile.id}`}>{t("admin.driverBadge")}</Badge>;
    }
    return <Badge variant="outline" data-testid={`badge-role-${profile.id}`}>{t("admin.customerBadge")}</Badge>;
  };

  const getUserOtherRoles = (profile: ProfileWithUser): ProfileWithUser[] => {
    if (!profiles) return [];
    return profiles.filter(p => p.userId === profile.userId && p.id !== profile.id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="page-admin-users">
      <div className="flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-users-title">
            {t("admin.usersTitle")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("admin.usersDesc")}
          </p>
        </div>
        {isMaster && (
          <Button onClick={() => setCreateAdminOpen(true)} data-testid="button-create-admin">
            <Plus className="h-4 w-4 mr-2" />
            {t("admin.newAdmin")}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card data-testid="stat-total-profiles">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{t("admin.totalUsers").replace("{count}", "")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{profiles?.length || 0}</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-customers">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">{t("admin.totalCustomers")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{totalCustomers}</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-drivers">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-500" />
              <span className="text-xs text-muted-foreground">{t("admin.driversRole")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{totalDrivers}</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-admins">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-purple-500" />
              <span className="text-xs text-muted-foreground">{t("admin.totalAdmins")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{totalAdmins}</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-from-customer-app">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{t("admin.sourceCustomerApp")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{fromCustomerApp}</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-from-driver-app">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{t("admin.sourceDriverApp")}</span>
            </div>
            <p className="text-xl font-bold mt-1">{fromDriverApp}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-row flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("admin.searchUsers")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-users"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[160px]" data-testid="select-role-filter">
            <SelectValue placeholder={t("admin.filterByRole")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allRoles")}</SelectItem>
            <SelectItem value="customer">{t("admin.customersRole")}</SelectItem>
            <SelectItem value="driver">{t("admin.driversRole")}</SelectItem>
            <SelectItem value="admin">{t("admin.administratorsRole")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-source-filter">
            <SelectValue placeholder={t("admin.filterBySource")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allSources")}</SelectItem>
            <SelectItem value="web_app">{t("admin.sourceWebApp")}</SelectItem>
            <SelectItem value="customer_app">{t("admin.sourceCustomerApp")}</SelectItem>
            <SelectItem value="driver_app">{t("admin.sourceDriverApp")}</SelectItem>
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
                  <div className="flex items-center gap-2 flex-wrap">
                    {getRoleBadge(profile)}
                    {getSourceBadge(profile)}
                    {getUserOtherRoles(profile).map(otherProfile => (
                      <Badge key={otherProfile.id} variant="outline" className="text-muted-foreground" data-testid={`badge-other-role-${otherProfile.id}`}>
                        {otherProfile.role === 'admin' ? t("role.admin") : otherProfile.role === 'driver' ? t("role.driver") : t("role.customer")}
                      </Badge>
                    ))}
                    {profile.user?.emailVerified ? (
                      <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-700" data-testid={`badge-verified-${profile.id}`}>
                        <MailCheck className="h-3 w-3 mr-1" />
                        {t("admin.verified")}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700" data-testid={`badge-unverified-${profile.id}`}>
                        <MailX className="h-3 w-3 mr-1" />
                        {t("admin.unverified")}
                      </Badge>
                    )}
                    {profile.accountType === 'company' && (
                      <Badge variant="outline" data-testid={`badge-company-${profile.id}`}>
                        <Building2 className="h-3 w-3 mr-1" />
                        {t("admin.companyBadge")}
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditUser(profile)}
                      data-testid={`button-edit-user-${profile.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    {isMaster && profile.userId !== myProfile?.userId && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openDeleteUser(profile, "profile")}
                        data-testid={`button-delete-role-${profile.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setViewProfile(profile)}
                      data-testid={`button-view-user-${profile.id}`}
                    >
                      {t("admin.viewDetails")}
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
              {t("admin.noUsersFound")}
            </p>
          </CardContent>
        </Card>
      )}

      <p className="text-sm text-muted-foreground">
        {t("admin.totalUsers").replace("{count}", String(filteredProfiles.length))}
      </p>

      <Dialog open={!!viewProfile} onOpenChange={(open) => { if (!open) setViewProfile(null); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-user-details">
          <DialogHeader>
            <DialogTitle>{t("admin.userDetailsTitle")}</DialogTitle>
            <DialogDescription>{t("admin.userDetailsDesc")}</DialogDescription>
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
                  <span>{viewProfile.accountType === 'company' ? t("admin.legalEntity") : t("admin.individual")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{t("admin.shipmentsCount")}: {viewProfile.totalMoves || 0}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">{t("admin.registeredFrom")}:</span>
                  {getSourceBadge(viewProfile)}
                </div>
              </div>

              {viewProfile.accountType === 'company' && (
                <div className="border-t pt-3 space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    {t("admin.companyData")}
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">{t("admin.legalName")}:</span> {viewProfile.companyName || "—"}</div>
                    <div><span className="text-muted-foreground">{t("admin.cnpj")}:</span> {viewProfile.cnpj || "—"}</div>
                    <div><span className="text-muted-foreground">{t("admin.tradeName")}:</span> {viewProfile.tradingName || "—"}</div>
                    <div><span className="text-muted-foreground">{t("admin.stateRegistration")}:</span> {viewProfile.stateRegistration || "—"}</div>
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
                    {t("admin.adminInfoTitle")}
                  </h4>
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-muted-foreground">{t("admin.levelLabel")}: </span>
                      {viewProfile.adminLevel === 'master' ? t("admin.masterLevel") : t("admin.restrictedLevel")}
                    </div>
                    {viewProfile.adminLevel === 'restricted' && viewProfile.adminPermissions && (viewProfile.adminPermissions as string[]).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-muted-foreground">{t("admin.permissionsLabel")}: </span>
                        {(viewProfile.adminPermissions as string[]).map(p => (
                          <Badge key={p} variant="outline">{ADMIN_PERMISSIONS.find(ap => ap.value === p)?.label || p}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {getUserOtherRoles(viewProfile).length > 0 && (
                <div className="border-t pt-3 space-y-2">
                  <h4 className="font-medium">{t("role.allRoles")}</h4>
                  <div className="flex flex-wrap gap-2">
                    {getRoleBadge(viewProfile)}
                    {getUserOtherRoles(viewProfile).map(otherProfile => (
                      <div key={otherProfile.id} className="flex items-center gap-1">
                        {getRoleBadge(otherProfile)}
                        {isMaster && viewProfile.userId !== myProfile?.userId && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => { setViewProfile(null); openDeleteUser(otherProfile, "profile"); }}
                            data-testid={`button-detail-delete-role-${otherProfile.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-row flex-wrap gap-2 pt-3 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setViewProfile(null); openEditUser(viewProfile); }}
                  data-testid="button-detail-edit-user"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  {t("admin.editUser") || "Edit User"}
                </Button>
                {isMaster && viewProfile.userId !== myProfile?.userId && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => { setViewProfile(null); openDeleteUser(viewProfile, "profile"); }}
                      data-testid="button-detail-delete-role"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      {t("role.deleteConfirm") || "Remove Role"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => { setViewProfile(null); openDeleteUser(viewProfile, "user"); }}
                      data-testid="button-detail-delete-user"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      {t("admin.deleteUser") || "Delete User"}
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={createAdminOpen} onOpenChange={setCreateAdminOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-create-admin">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              {t("admin.createAdminTitle")}
            </DialogTitle>
            <DialogDescription>{t("admin.createAdminDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("admin.firstName")}</Label>
                <Input
                  placeholder={t("admin.firstName")}
                  value={newAdmin.firstName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, firstName: e.target.value })}
                  data-testid="input-admin-firstname"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.lastName")}</Label>
                <Input
                  placeholder={t("admin.lastName")}
                  value={newAdmin.lastName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, lastName: e.target.value })}
                  data-testid="input-admin-lastname"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.email")}</Label>
              <Input
                type="email"
                placeholder="admin@maav.com"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                data-testid="input-new-admin-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.passwordField")}</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("admin.passwordPlaceholder")}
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
              {newAdmin.password && (
                <div className="space-y-1.5 pt-1" data-testid="admin-password-strength-indicator">
                  {(() => {
                    const { met } = checkPasswordStrength(newAdmin.password);
                    const requirements = getPasswordRequirements(t);
                    return requirements.map((req: string, i: number) => (
                      <div key={i} className={`flex items-center gap-2 text-xs ${met[i] ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                        <CheckCircle2 className={`w-3 h-3 flex-shrink-0 ${met[i] ? 'opacity-100' : 'opacity-30'}`} />
                        <span>{req}</span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.accessLevel")}</Label>
              <Select
                value={newAdmin.adminLevel}
                onValueChange={(v) => setNewAdmin({ ...newAdmin, adminLevel: v as "master" | "restricted" })}
              >
                <SelectTrigger data-testid="select-admin-level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="master">{t("admin.masterOption")}</SelectItem>
                  <SelectItem value="restricted">{t("admin.restrictedOption")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {newAdmin.adminLevel === 'restricted' && (
              <div className="space-y-2">
                <Label>{t("admin.permissionsTitle")}</Label>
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
                <p className="text-xs text-muted-foreground">{t("admin.clickPermissions")}</p>
              </div>
            )}
            <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateAdminOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                onClick={() => createAdminMutation.mutate(newAdmin)}
                disabled={createAdminMutation.isPending || !newAdmin.email || !newAdmin.password || !newAdmin.firstName || !newAdmin.lastName}
                data-testid="button-submit-create-admin"
              >
                {createAdminMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {t("admin.createAdminBtn")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editUserOpen} onOpenChange={setEditUserOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-edit-user">
          <DialogHeader>
            <DialogTitle>{t("admin.editUser") || "Edit User"}</DialogTitle>
            <DialogDescription>
              {editingUser?.user?.firstName} {editingUser?.user?.lastName} ({editingUser?.user?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.role") || "Role"}</Label>
              <Select value={editForm.role} onValueChange={(val) => setEditForm(prev => ({ ...prev, role: val }))}>
                <SelectTrigger data-testid="select-edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">{t("admin.customerBadge")}</SelectItem>
                  <SelectItem value="driver">{t("admin.driverBadge")}</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.phone") || "Phone"}</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                data-testid="input-edit-phone"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.verificationStatus") || "Verification Status"}</Label>
              <Select value={editForm.verificationStatus} onValueChange={(val) => setEditForm(prev => ({ ...prev, verificationStatus: val }))}>
                <SelectTrigger data-testid="select-edit-verification">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">{t("admin.pending") || "Pending"}</SelectItem>
                  <SelectItem value="approved">{t("admin.approved") || "Approved"}</SelectItem>
                  <SelectItem value="rejected">{t("admin.rejected") || "Rejected"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={editForm.canBeDriver}
                onCheckedChange={(checked) => setEditForm(prev => ({ ...prev, canBeDriver: !!checked }))}
                data-testid="checkbox-can-be-driver"
              />
              <Label>{t("admin.canBeDriver") || "Can Be Driver"}</Label>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.bio") || "Bio"}</Label>
              <Textarea
                value={editForm.bio}
                onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                data-testid="input-edit-bio"
              />
            </div>
            <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditUserOpen(false)} data-testid="button-edit-user-cancel">
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleEditSave}
                disabled={editUserMutation.isPending}
                data-testid="button-edit-user-save"
              >
                {editUserMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                <Save className="h-4 w-4 mr-1" />
                {t("common.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteUserOpen} onOpenChange={setDeleteUserOpen}>
        <AlertDialogContent data-testid="dialog-delete-user">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteProfileMode === "profile" ? (t("role.deleteConfirm") || "Remove this role?") : (t("admin.deleteUser") || "Delete User")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteProfileMode === "profile"
                ? `${t("role.deleteConfirm") || "Remove this role?"} (${deletingUser?.role === 'admin' ? t("role.admin") : deletingUser?.role === 'driver' ? t("role.driver") : t("role.customer")})`
                : (t("admin.deleteUserConfirm") || "Are you sure you want to delete this user? This action cannot be undone.")}
              {deletingUser && (
                <span className="block mt-2 font-medium">
                  {deletingUser.user?.firstName} {deletingUser.user?.lastName} ({deletingUser.user?.email})
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-user-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-delete-user-confirm"
            >
              {deleteUserMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("common.delete") || "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
