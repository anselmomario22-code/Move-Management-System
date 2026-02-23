import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation, tVehicleName } from "@/lib/i18n";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { formatDate, formatDateTime } from "@/lib/date-format";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Loader2,
  Truck,
  Edit,
  Trash2,
  Save,
  Eye,
  CheckCircle,
  XCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Star,
  FileText,
  Shield,
  Users,
  Clock,
  ExternalLink,
} from "lucide-react";
import type { ProfileWithUser } from "@shared/schema";

function getVerificationBadge(status: string | null) {
  switch (status) {
    case "approved":
      return <Badge variant="default" className="bg-green-600 dark:bg-green-700">{status}</Badge>;
    case "rejected":
      return <Badge variant="destructive">{status}</Badge>;
    default:
      return <Badge variant="outline">{status || "pending"}</Badge>;
  }
}



function DocumentLink({ url, label }: { url: string | null | undefined; label: string }) {
  if (!url) {
    return <span className="text-muted-foreground text-sm">Not uploaded</span>;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-sm text-primary underline inline-flex items-center gap-1"
      data-testid={`link-document-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      {label}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export default function AdminDrivers() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { data: vehicleTypesList } = useVehicleTypes();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [viewDriver, setViewDriver] = useState<ProfileWithUser | null>(null);
  const [editDriverOpen, setEditDriverOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<ProfileWithUser | null>(null);
  const [editForm, setEditForm] = useState({
    verificationStatus: "",
    verificationNotes: "",
    vehicleTypeId: "",
    licensePlate: "",
    phone: "",
    isAvailable: true,
  });
  const [deleteDriverOpen, setDeleteDriverOpen] = useState(false);
  const [deletingDriver, setDeletingDriver] = useState<ProfileWithUser | null>(null);

  const { data: drivers, isLoading } = useQuery<ProfileWithUser[]>({
    queryKey: ["/api/admin/drivers"],
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, any> }) => {
      const res = await apiRequest("PATCH", `/api/admin/drivers/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/drivers"] });
      toast({ title: t("adminDrivers.driverUpdated") });
      setEditDriverOpen(false);
      setEditingDriver(null);
      setViewDriver(null);
    },
    onError: (error: Error) => {
      toast({ title: t("adminDrivers.updateFailed"), description: error.message, variant: "destructive" });
    },
  });

  const deleteDriverMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/drivers/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/drivers"] });
      toast({ title: t("adminDrivers.driverDeleted") });
      setDeleteDriverOpen(false);
      setDeletingDriver(null);
      setViewDriver(null);
    },
    onError: (error: Error) => {
      toast({ title: t("adminDrivers.deleteFailed"), description: error.message, variant: "destructive" });
    },
  });

  const filteredDrivers = drivers?.filter((d) => {
    const fullName = `${d.user?.firstName || ""} ${d.user?.lastName || ""}`.toLowerCase();
    const email = (d.user?.email || "").toLowerCase();
    const phone = (d.phone || "").toLowerCase();
    const matchesSearch =
      search === "" ||
      fullName.includes(search.toLowerCase()) ||
      email.includes(search.toLowerCase()) ||
      phone.includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || (d.verificationStatus || "pending") === statusFilter;
    const matchesSource =
      sourceFilter === "all" || ((d as any).registeredFrom || "web_app") === sourceFilter;
    return matchesSearch && matchesStatus && matchesSource;
  }) || [];

  const fromWebApp = drivers?.filter(d => ((d as any).registeredFrom || "web_app") === "web_app").length || 0;
  const fromDriverApp = drivers?.filter(d => (d as any).registeredFrom === "driver_app").length || 0;

  const totalCount = drivers?.length || 0;
  const pendingCount = drivers?.filter((d) => (d.verificationStatus || "pending") === "pending").length || 0;
  const approvedCount = drivers?.filter((d) => d.verificationStatus === "approved").length || 0;
  const rejectedCount = drivers?.filter((d) => d.verificationStatus === "rejected").length || 0;

  function getVehicleTypeName(driver: ProfileWithUser): string {
    if (driver.vehicleType) {
      return tVehicleName(driver.vehicleType.type);
    }
    return "—";
  }

  function openEditDriver(driver: ProfileWithUser) {
    setEditingDriver(driver);
    setEditForm({
      verificationStatus: driver.verificationStatus || "pending",
      verificationNotes: driver.verificationNotes || "",
      vehicleTypeId: driver.vehicleTypeId ? String(driver.vehicleTypeId) : "",
      licensePlate: driver.licensePlate || "",
      phone: driver.phone || "",
      isAvailable: driver.isAvailable ?? true,
    });
    setEditDriverOpen(true);
  }

  function handleEditSave() {
    if (!editingDriver) return;
    const data: Record<string, any> = {};
    if (editForm.verificationStatus !== (editingDriver.verificationStatus || "pending"))
      data.verificationStatus = editForm.verificationStatus;
    if (editForm.verificationNotes !== (editingDriver.verificationNotes || ""))
      data.verificationNotes = editForm.verificationNotes;
    if (editForm.vehicleTypeId && Number(editForm.vehicleTypeId) !== editingDriver.vehicleTypeId)
      data.vehicleTypeId = Number(editForm.vehicleTypeId);
    if (editForm.licensePlate !== (editingDriver.licensePlate || ""))
      data.licensePlate = editForm.licensePlate;
    if (editForm.phone !== (editingDriver.phone || ""))
      data.phone = editForm.phone;
    if (editForm.isAvailable !== (editingDriver.isAvailable ?? true))
      data.isAvailable = editForm.isAvailable;

    if (Object.keys(data).length === 0) {
      setEditDriverOpen(false);
      return;
    }
    updateDriverMutation.mutate({ id: editingDriver.id, data });
  }

  function handleApprove(driver: ProfileWithUser) {
    updateDriverMutation.mutate({
      id: driver.id,
      data: { verificationStatus: "approved", canBeDriver: true },
    });
  }

  function handleReject(driver: ProfileWithUser, notes: string) {
    updateDriverMutation.mutate({
      id: driver.id,
      data: { verificationStatus: "rejected", verificationNotes: notes },
    });
  }

  function openDeleteDriver(driver: ProfileWithUser) {
    setDeletingDriver(driver);
    setDeleteDriverOpen(true);
  }

  function handleDeleteDriver() {
    if (!deletingDriver) return;
    deleteDriverMutation.mutate(deletingDriver.id);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="page-admin-drivers">
      <div>
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-drivers-title">
          {t("adminDrivers.title")}
        </h1>
        <p className="text-muted-foreground mt-1">
          {t("adminDrivers.description")}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card data-testid="card-stat-total">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{t("adminDrivers.totalDrivers")}</span>
            </div>
            <p className="text-2xl font-bold mt-1" data-testid="text-stat-total">{totalCount}</p>
          </CardContent>
        </Card>
        <Card data-testid="card-stat-pending">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <span className="text-sm text-muted-foreground">{t("adminDrivers.pendingDrivers")}</span>
            </div>
            <p className="text-2xl font-bold mt-1" data-testid="text-stat-pending">{pendingCount}</p>
          </CardContent>
        </Card>
        <Card data-testid="card-stat-approved">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm text-muted-foreground">{t("adminDrivers.approvedDrivers")}</span>
            </div>
            <p className="text-2xl font-bold mt-1" data-testid="text-stat-approved">{approvedCount}</p>
          </CardContent>
        </Card>
        <Card data-testid="card-stat-rejected">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-sm text-muted-foreground">{t("adminDrivers.rejectedDrivers")}</span>
            </div>
            <p className="text-2xl font-bold mt-1" data-testid="text-stat-rejected">{rejectedCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-row flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("adminDrivers.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-drivers"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
            <SelectValue placeholder={t("adminDrivers.filterByStatus")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("adminDrivers.allStatuses")}</SelectItem>
            <SelectItem value="pending">{t("admin.pending")}</SelectItem>
            <SelectItem value="approved">{t("admin.approved")}</SelectItem>
            <SelectItem value="rejected">{t("admin.rejected")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-source-filter">
            <SelectValue placeholder={t("admin.filterBySource")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allSources")}</SelectItem>
            <SelectItem value="web_app">{t("admin.sourceWebApp")}</SelectItem>
            <SelectItem value="driver_app">{t("admin.sourceDriverApp")}</SelectItem>
            <SelectItem value="customer_app">{t("admin.sourceCustomerApp")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-4 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : filteredDrivers.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("adminDrivers.photo")}</TableHead>
                  <TableHead>{t("adminDrivers.name")}</TableHead>
                  <TableHead>{t("admin.email")}</TableHead>
                  <TableHead>{t("admin.phone")}</TableHead>
                  <TableHead>{t("admin.vehicleType")}</TableHead>
                  <TableHead>{t("adminDrivers.licensePlate")}</TableHead>
                  <TableHead>{t("admin.registeredFrom")}</TableHead>
                  <TableHead>{t("admin.verificationStatus")}</TableHead>
                  <TableHead>{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrivers.map((driver) => (
                  <TableRow key={driver.id} data-testid={`row-driver-${driver.id}`}>
                    <TableCell>
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={driver.profilePhotoUrl || driver.user?.profileImageUrl || undefined} />
                        <AvatarFallback>
                          {driver.user?.firstName?.[0]}{driver.user?.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium" data-testid={`text-driver-name-${driver.id}`}>
                        {driver.user?.firstName} {driver.user?.lastName}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground" data-testid={`text-driver-email-${driver.id}`}>
                        {driver.user?.email || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm" data-testid={`text-driver-phone-${driver.id}`}>
                        {driver.phone || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm" data-testid={`text-driver-vehicle-${driver.id}`}>
                        {getVehicleTypeName(driver)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono" data-testid={`text-driver-plate-${driver.id}`}>
                        {driver.licensePlate || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          (driver as any).registeredFrom === "driver_app"
                            ? "text-orange-600 border-orange-300 dark:text-orange-400 dark:border-orange-700"
                            : (driver as any).registeredFrom === "customer_app"
                            ? "text-teal-600 border-teal-300 dark:text-teal-400 dark:border-teal-700"
                            : "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700"
                        }
                        data-testid={`badge-source-${driver.id}`}
                      >
                        {(driver as any).registeredFrom === "driver_app"
                          ? t("admin.sourceDriverApp")
                          : (driver as any).registeredFrom === "customer_app"
                          ? t("admin.sourceCustomerApp")
                          : t("admin.sourceWebApp")}
                      </Badge>
                    </TableCell>
                    <TableCell data-testid={`badge-driver-status-${driver.id}`}>
                      {getVerificationBadge(driver.verificationStatus)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewDriver(driver)}
                          data-testid={`button-view-driver-${driver.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {t("admin.viewDetails")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDriver(driver)}
                          data-testid={`button-edit-driver-${driver.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        {driver.verificationStatus === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleApprove(driver)}
                              data-testid={`button-approve-driver-${driver.id}`}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleReject(driver, "")}
                              data-testid={`button-reject-driver-${driver.id}`}
                            >
                              <XCircle className="h-4 w-4 text-destructive" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteDriver(driver)}
                          data-testid={`button-delete-driver-${driver.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-muted-foreground" data-testid="text-no-drivers">
              {t("adminDrivers.noDriversFound")}
            </p>
          </CardContent>
        </Card>
      )}

      <p className="text-sm text-muted-foreground" data-testid="text-driver-count">
        {t("adminDrivers.totalCount").replace("{count}", String(filteredDrivers.length))}
      </p>

      <Dialog open={!!viewDriver} onOpenChange={(open) => { if (!open) setViewDriver(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" data-testid="dialog-driver-details">
          <DialogHeader>
            <DialogTitle>{t("adminDrivers.driverDetails")}</DialogTitle>
            <DialogDescription>{t("adminDrivers.driverDetailsDesc")}</DialogDescription>
          </DialogHeader>
          {viewDriver && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={viewDriver.profilePhotoUrl || viewDriver.user?.profileImageUrl || undefined} />
                  <AvatarFallback className="text-xl">
                    {viewDriver.user?.firstName?.[0]}{viewDriver.user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xl font-semibold" data-testid="text-detail-driver-name">
                    {viewDriver.user?.firstName} {viewDriver.user?.lastName}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {getVerificationBadge(viewDriver.verificationStatus)}
                    {viewDriver.isAvailable ? (
                      <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-700">
                        {t("common.online")}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        {t("common.offline")}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <Tabs defaultValue="personal" data-testid="tabs-driver-details">
                <TabsList className="w-full">
                  <TabsTrigger value="personal" data-testid="tab-personal">{t("adminDrivers.personal")}</TabsTrigger>
                  <TabsTrigger value="vehicle" data-testid="tab-vehicle">{t("adminDrivers.vehicle")}</TabsTrigger>
                  <TabsTrigger value="documents" data-testid="tab-documents">{t("adminDrivers.documents")}</TabsTrigger>
                  <TabsTrigger value="status" data-testid="tab-status">{t("common.status")}</TabsTrigger>
                </TabsList>

                <TabsContent value="personal" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span data-testid="text-detail-email">{viewDriver.user?.email || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span data-testid="text-detail-phone">{viewDriver.phone || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">CPF: </span>
                      <span data-testid="text-detail-cpf">{viewDriver.cpf || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.dateOfBirth")}: </span>
                      <span data-testid="text-detail-dob">{viewDriver.dateOfBirth || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span data-testid="text-detail-location">
                        {[viewDriver.city, viewDriver.state].filter(Boolean).join(", ") || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.address")}: </span>
                      <span data-testid="text-detail-address">{viewDriver.address || "—"}</span>
                    </div>
                  </div>
                  <div className="border-t pt-3">
                    <h4 className="font-medium text-sm mb-2">{t("adminDrivers.emergencyContact")}</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-muted-foreground">{t("adminDrivers.name")}: </span>
                        <span data-testid="text-detail-emergency-name">{viewDriver.emergencyContactName || "—"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("admin.phone")}: </span>
                        <span data-testid="text-detail-emergency-phone">{viewDriver.emergencyContactPhone || "—"}</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="vehicle" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">{t("admin.vehicleType")}: </span>
                      <span className="font-medium" data-testid="text-detail-vehicle-type">
                        {getVehicleTypeName(viewDriver)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.vehicleModel")}: </span>
                      <span data-testid="text-detail-vehicle-model">{viewDriver.vehicleModel || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.vehicleYear")}: </span>
                      <span data-testid="text-detail-vehicle-year">{viewDriver.vehicleYear || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.vehicleColor")}: </span>
                      <span data-testid="text-detail-vehicle-color">{viewDriver.vehicleColor || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.licensePlate")}: </span>
                      <span className="font-mono font-medium" data-testid="text-detail-license-plate">
                        {viewDriver.licensePlate || "—"}
                      </span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="documents" className="space-y-3 mt-4">
                  <div className="grid grid-cols-1 gap-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("adminDrivers.profilePhoto")}</span>
                      <DocumentLink url={viewDriver.profilePhotoUrl} label="Profile Photo" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-muted-foreground">{t("adminDrivers.driverLicense")}</span>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {t("adminDrivers.licenseNumber")}: {viewDriver.driverLicenseNumber || "—"} | {t("adminDrivers.expiry")}: {viewDriver.driverLicenseExpiry || "—"}
                        </div>
                      </div>
                      <DocumentLink url={viewDriver.driverLicenseUrl} label="Driver License" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("adminDrivers.vehicleRegistration")}</span>
                      <DocumentLink url={viewDriver.vehicleRegistrationUrl} label="Vehicle Registration" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("adminDrivers.insurance")}</span>
                      <DocumentLink url={viewDriver.insuranceUrl} label="Insurance" />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="status" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">{t("admin.verificationStatus")}: </span>
                      {getVerificationBadge(viewDriver.verificationStatus)}
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("adminDrivers.applicationDate")}: </span>
                      <span data-testid="text-detail-app-date">
                        {formatDate(viewDriver.driverApplicationDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("adminDrivers.availability")}: </span>
                      <span data-testid="text-detail-availability">
                        {viewDriver.isAvailable ? t("common.online") : t("common.offline")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-amber-500" />
                      <span className="text-muted-foreground">{t("adminDrivers.rating")}: </span>
                      <span data-testid="text-detail-rating">{viewDriver.rating?.toFixed(1) || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("adminDrivers.totalMoves")}: </span>
                      <span data-testid="text-detail-total-moves">{viewDriver.totalMoves || 0}</span>
                    </div>
                  </div>
                  {viewDriver.verificationNotes && (
                    <div className="border-t pt-3">
                      <span className="text-sm text-muted-foreground">{t("adminDrivers.verificationNotes")}: </span>
                      <p className="text-sm mt-1" data-testid="text-detail-notes">{viewDriver.verificationNotes}</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="flex flex-row flex-wrap gap-2 pt-3 border-t">
                {viewDriver.verificationStatus !== "approved" && (
                  <Button
                    size="sm"
                    onClick={() => handleApprove(viewDriver)}
                    disabled={updateDriverMutation.isPending}
                    data-testid="button-detail-approve"
                  >
                    {updateDriverMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {t("admin.approved")}
                  </Button>
                )}
                {viewDriver.verificationStatus !== "rejected" && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleReject(viewDriver, "")}
                    disabled={updateDriverMutation.isPending}
                    data-testid="button-detail-reject"
                  >
                    {updateDriverMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                    <XCircle className="h-4 w-4 mr-1" />
                    {t("admin.rejected")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setViewDriver(null); openEditDriver(viewDriver); }}
                  data-testid="button-detail-edit"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  {t("common.edit")}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => { setViewDriver(null); openDeleteDriver(viewDriver); }}
                  data-testid="button-detail-delete"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {t("common.delete")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={editDriverOpen} onOpenChange={setEditDriverOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-edit-driver">
          <DialogHeader>
            <DialogTitle>{t("adminDrivers.editDriver")}</DialogTitle>
            <DialogDescription>
              {editingDriver?.user?.firstName} {editingDriver?.user?.lastName} ({editingDriver?.user?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.verificationStatus")}</Label>
              <Select
                value={editForm.verificationStatus}
                onValueChange={(val) => setEditForm((prev) => ({ ...prev, verificationStatus: val }))}
              >
                <SelectTrigger data-testid="select-edit-verification-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">{t("admin.pending")}</SelectItem>
                  <SelectItem value="approved">{t("admin.approved")}</SelectItem>
                  <SelectItem value="rejected">{t("admin.rejected")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminDrivers.verificationNotes")}</Label>
              <Textarea
                value={editForm.verificationNotes}
                onChange={(e) => setEditForm((prev) => ({ ...prev, verificationNotes: e.target.value }))}
                placeholder={t("adminDrivers.notesPlaceholder")}
                data-testid="textarea-edit-notes"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.vehicleType")}</Label>
              <Select
                value={editForm.vehicleTypeId}
                onValueChange={(val) => setEditForm((prev) => ({ ...prev, vehicleTypeId: val }))}
              >
                <SelectTrigger data-testid="select-edit-vehicle-type">
                  <SelectValue placeholder={t("admin.selectVehicle")} />
                </SelectTrigger>
                <SelectContent>
                  {vehicleTypesList?.map((vt) => (
                    <SelectItem key={vt.id} value={String(vt.id)}>
                      {tVehicleName(vt.type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminDrivers.licensePlate")}</Label>
              <Input
                value={editForm.licensePlate}
                onChange={(e) => setEditForm((prev) => ({ ...prev, licensePlate: e.target.value }))}
                data-testid="input-edit-license-plate"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.phone")}</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                data-testid="input-edit-phone"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminDrivers.availability")}</Label>
              <Select
                value={editForm.isAvailable ? "true" : "false"}
                onValueChange={(val) => setEditForm((prev) => ({ ...prev, isAvailable: val === "true" }))}
              >
                <SelectTrigger data-testid="select-edit-availability">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">{t("common.online")}</SelectItem>
                  <SelectItem value="false">{t("common.offline")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-row flex-wrap justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditDriverOpen(false)} data-testid="button-edit-cancel">
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleEditSave}
                disabled={updateDriverMutation.isPending}
                data-testid="button-edit-save"
              >
                {updateDriverMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                <Save className="h-4 w-4 mr-1" />
                {t("common.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDriverOpen} onOpenChange={setDeleteDriverOpen}>
        <AlertDialogContent data-testid="dialog-delete-driver">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("adminDrivers.deleteDriver")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("adminDrivers.deleteConfirm")}
              {deletingDriver && (
                <span className="block mt-2 font-medium">
                  {deletingDriver.user?.firstName} {deletingDriver.user?.lastName} ({deletingDriver.user?.email})
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDriver}
              className="bg-destructive text-destructive-foreground"
              data-testid="button-delete-confirm"
            >
              {deleteDriverMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
