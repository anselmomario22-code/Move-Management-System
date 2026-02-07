import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { tVehicleName, useTranslation } from "@/lib/i18n";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Package,
  Search,
  XCircle,
  CheckCircle,
  UserPlus,
  Loader2,
  Clock,
  Truck,
  MapPin,
  Calendar,
  Filter,
  Edit,
  Trash2,
  Save,
} from "lucide-react";

type ShipmentStatus = "pending" | "accepted" | "in_progress" | "completed" | "cancelled";

const statusBadgeVariant: Record<ShipmentStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  accepted: "default",
  in_progress: "outline",
  completed: "default",
  cancelled: "destructive",
};

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function TimelineEvent({ label, date, icon: Icon, isLast }: { label: string; date: string | null; icon: any; isLast?: boolean }) {
  return (
    <div className="flex gap-3 items-start">
      <div className="flex flex-col items-center">
        <div className={`rounded-full p-1.5 ${date ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        {!isLast && <div className="w-px h-6 bg-border" />}
      </div>
      <div className="pb-4">
        <p className={`text-sm font-medium ${date ? "text-foreground" : "text-muted-foreground"}`}>{label}</p>
        {date && (
          <p className="text-xs text-muted-foreground">
            {format(new Date(date), "MMM dd, yyyy HH:mm")}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AdminShipments() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [cityFilter, setCityFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedShipment, setSelectedShipment] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [assignDriverId, setAssignDriverId] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [actionDialog, setActionDialog] = useState<"assign" | "cancel" | null>(null);
  const [actionShipment, setActionShipment] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editShipment, setEditShipment] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    status: "",
    pickupAddress: "",
    dropoffAddress: "",
    price: "",
    deliveryNotes: "",
    description: "",
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteShipment, setDeleteShipment] = useState<any>(null);

  const STATUS_OPTIONS: { value: ShipmentStatus; label: string }[] = [
    { value: "pending", label: t("status.pending") },
    { value: "accepted", label: t("admin.accepted") },
    { value: "in_progress", label: t("admin.inTransit") },
    { value: "completed", label: t("admin.completed") },
    { value: "cancelled", label: t("admin.cancelled") },
  ];

  const statusLabel: Record<ShipmentStatus, string> = {
    pending: t("status.pending"),
    accepted: t("admin.accepted"),
    in_progress: t("admin.inTransit"),
    completed: t("admin.completed"),
    cancelled: t("admin.cancelled"),
  };

  function StatusBadgeInline({ status }: { status: string }) {
    const s = status as ShipmentStatus;
    const variant = statusBadgeVariant[s] || "secondary";
    const label = statusLabel[s] || status;
    return (
      <Badge variant={variant} data-testid={`badge-status-${status}`}>
        {label}
      </Badge>
    );
  }

  function getCustomerName(shipment: any): string {
    if (shipment.customer?.user) {
      const { firstName, lastName } = shipment.customer.user;
      return [firstName, lastName].filter(Boolean).join(" ") || "N/A";
    }
    return "N/A";
  }

  function getDriverName(shipment: any): string {
    if (shipment.driver?.user) {
      const { firstName, lastName } = shipment.driver.user;
      return [firstName, lastName].filter(Boolean).join(" ") || "N/A";
    }
    return "N/A";
  }

  const queryParams = new URLSearchParams();
  if (statusFilter && statusFilter !== "all") queryParams.set("status", statusFilter);
  if (cityFilter) queryParams.set("city", cityFilter);
  if (dateFrom) queryParams.set("dateFrom", dateFrom);
  if (dateTo) queryParams.set("dateTo", dateTo);
  const queryString = queryParams.toString();

  const { data: shipments, isLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/shipments", statusFilter, cityFilter, dateFrom, dateTo],
    queryFn: async () => {
      const url = queryString
        ? `/api/admin/shipments?${queryString}`
        : "/api/admin/shipments";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch shipments");
      return res.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/shipments/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipments"] });
      toast({ title: t("admin.shipmentUpdated"), description: t("admin.shipmentUpdatedDesc") });
      setDetailOpen(false);
      setActionDialog(null);
      setActionShipment(null);
      setCancelReason("");
      setAssignDriverId("");
    },
    onError: (error: Error) => {
      toast({ title: t("admin.updateFailed"), description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/admin/shipments/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipments"] });
      toast({ title: t("admin.shipmentDeleted") || "Shipment deleted", description: t("admin.shipmentDeletedDesc") || "The shipment has been removed." });
      setDeleteDialogOpen(false);
      setDeleteShipment(null);
      setDetailOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: t("admin.deleteFailed"), description: error.message, variant: "destructive" });
    },
  });

  function handleMarkDelivered(shipment: any) {
    updateMutation.mutate({ id: shipment.id, data: { status: "completed" } });
  }

  function handleCancelShipment() {
    if (!actionShipment) return;
    updateMutation.mutate({
      id: actionShipment.id,
      data: { status: "cancelled", cancellationReason: cancelReason || "Cancelled by admin" },
    });
  }

  function handleAssignDriver() {
    if (!actionShipment || !assignDriverId) return;
    updateMutation.mutate({
      id: actionShipment.id,
      data: { driverId: parseInt(assignDriverId, 10) },
    });
  }

  function openDetail(shipment: any) {
    setSelectedShipment(shipment);
    setDetailOpen(true);
  }

  function openAction(type: "assign" | "cancel", shipment: any, e: React.MouseEvent) {
    e.stopPropagation();
    setActionShipment(shipment);
    setActionDialog(type);
    setCancelReason("");
    setAssignDriverId("");
  }

  function openEditDialog(shipment: any, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setEditShipment(shipment);
    setEditForm({
      status: shipment.status || "",
      pickupAddress: shipment.pickupAddress || "",
      dropoffAddress: shipment.dropoffAddress || "",
      price: shipment.price != null ? String(shipment.price) : "",
      deliveryNotes: shipment.deliveryNotes || "",
      description: shipment.description || "",
    });
    setEditDialogOpen(true);
  }

  function handleEditSave() {
    if (!editShipment) return;
    const data: any = {};
    if (editForm.status && editForm.status !== editShipment.status) data.status = editForm.status;
    if (editForm.pickupAddress !== (editShipment.pickupAddress || "")) data.pickupAddress = editForm.pickupAddress;
    if (editForm.dropoffAddress !== (editShipment.dropoffAddress || "")) data.dropoffAddress = editForm.dropoffAddress;
    if (editForm.price !== String(editShipment.price || "")) data.price = parseInt(editForm.price, 10);
    if (editForm.deliveryNotes !== (editShipment.deliveryNotes || "")) data.deliveryNotes = editForm.deliveryNotes;
    if (editForm.description !== (editShipment.description || "")) data.description = editForm.description;
    
    if (Object.keys(data).length === 0) {
      setEditDialogOpen(false);
      return;
    }
    updateMutation.mutate({ id: editShipment.id, data });
    setEditDialogOpen(false);
  }

  function openDeleteDialog(shipment: any, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setDeleteShipment(shipment);
    setDeleteDialogOpen(true);
  }

  function handleDelete() {
    if (!deleteShipment) return;
    deleteMutation.mutate(deleteShipment.id);
  }

  function clearFilters() {
    setStatusFilter("all");
    setCityFilter("");
    setDateFrom("");
    setDateTo("");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="page-admin-shipments">
      <div>
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-page-title">
          {t("admin.shipmentManagement")}
        </h1>
        <p className="text-muted-foreground mt-1">
          {t("admin.shipmentManagementDesc")}
        </p>
      </div>

      <Card data-testid="card-filters">
        <CardContent className="p-4">
          <div className="flex flex-row flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t("admin.status")}</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder={t("admin.allStatuses")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.allStatuses")}</SelectItem>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t("admin.city")}</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder={t("admin.filterByCity")}
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="pl-8 w-40"
                  data-testid="input-city-filter"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t("admin.dateFrom")}</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-40"
                data-testid="input-date-from"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t("admin.dateTo")}</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-40"
                data-testid="input-date-to"
              />
            </div>

            <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
              <Filter className="h-4 w-4 mr-1" />
              {t("common.clear")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="card-shipments-table">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : !shipments || shipments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <Package className="h-8 w-8" />
              <p data-testid="text-no-shipments">{t("admin.noShipments")}</p>
            </div>
          ) : (
            <Table data-testid="table-shipments">
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>{t("admin.customer")}</TableHead>
                  <TableHead>{t("admin.driver")}</TableHead>
                  <TableHead>{t("admin.vehicle")}</TableHead>
                  <TableHead>{t("admin.status")}</TableHead>
                  <TableHead>{t("admin.price")}</TableHead>
                  <TableHead>{t("common.date")}</TableHead>
                  <TableHead>{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shipments.map((shipment: any) => (
                  <TableRow
                    key={shipment.id}
                    className="cursor-pointer"
                    onClick={() => openDetail(shipment)}
                    data-testid={`row-shipment-${shipment.id}`}
                  >
                    <TableCell className="font-medium" data-testid={`text-shipment-id-${shipment.id}`}>
                      #{shipment.id}
                    </TableCell>
                    <TableCell data-testid={`text-customer-${shipment.id}`}>
                      {getCustomerName(shipment)}
                    </TableCell>
                    <TableCell data-testid={`text-driver-${shipment.id}`}>
                      {getDriverName(shipment)}
                    </TableCell>
                    <TableCell data-testid={`text-vehicle-${shipment.id}`}>
                      {shipment.vehicleType ? tVehicleName(shipment.vehicleType.type) : "N/A"}
                    </TableCell>
                    <TableCell>
                      <StatusBadgeInline status={shipment.status} />
                    </TableCell>
                    <TableCell data-testid={`text-price-${shipment.id}`}>
                      {shipment.price != null ? formatCurrency(shipment.price) : "N/A"}
                    </TableCell>
                    <TableCell data-testid={`text-date-${shipment.id}`}>
                      {shipment.createdAt
                        ? format(new Date(shipment.createdAt), "MMM dd, yyyy")
                        : "N/A"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => openEditDialog(shipment, e)}
                          data-testid={`button-edit-${shipment.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => openDeleteDialog(shipment, e)}
                          data-testid={`button-delete-${shipment.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        {shipment.status !== "completed" && shipment.status !== "cancelled" && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => openAction("assign", shipment, e)}
                              data-testid={`button-assign-driver-${shipment.id}`}
                            >
                              <UserPlus className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkDelivered(shipment);
                              }}
                              disabled={updateMutation.isPending}
                              data-testid={`button-mark-delivered-${shipment.id}`}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => openAction("cancel", shipment, e)}
                              data-testid={`button-cancel-${shipment.id}`}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-shipment-detail">
          <DialogHeader>
            <DialogTitle data-testid="text-detail-title">
              {t("admin.shipmentDetail")} #{selectedShipment?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedShipment && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("admin.customer")}</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-customer">
                    {getCustomerName(selectedShipment)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("admin.driver")}</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-driver">
                    {getDriverName(selectedShipment)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("admin.vehicle")}</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-vehicle">
                    {selectedShipment.vehicleType ? tVehicleName(selectedShipment.vehicleType.type) : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("admin.status")}</p>
                  <StatusBadgeInline status={selectedShipment.status} />
                </div>
                <div>
                  <p className="text-muted-foreground">{t("admin.price")}</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-price">
                    {selectedShipment.price != null ? formatCurrency(selectedShipment.price) : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("common.date")}</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-date">
                    {selectedShipment.createdAt
                      ? format(new Date(selectedShipment.createdAt), "MMM dd, yyyy HH:mm")
                      : "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground text-sm mb-1">{t("admin.pickup")}</p>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-foreground" data-testid="text-detail-pickup">
                    {selectedShipment.pickupAddress || "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground text-sm mb-1">{t("admin.dropoff")}</p>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-foreground" data-testid="text-detail-dropoff">
                    {selectedShipment.dropoffAddress || "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground mb-3">{t("admin.timeline")}</p>
                <div data-testid="timeline-events">
                  <TimelineEvent
                    label={t("admin.created")}
                    date={selectedShipment.createdAt}
                    icon={Clock}
                  />
                  <TimelineEvent
                    label={t("admin.accepted")}
                    date={selectedShipment.acceptedAt}
                    icon={CheckCircle}
                  />
                  <TimelineEvent
                    label={t("admin.inTransit")}
                    date={selectedShipment.inTransitAt || selectedShipment.pickedUpAt}
                    icon={Truck}
                  />
                  <TimelineEvent
                    label={t("admin.completed")}
                    date={selectedShipment.completedAt}
                    icon={CheckCircle}
                    isLast={!selectedShipment.cancelledAt}
                  />
                  {selectedShipment.cancelledAt && (
                    <TimelineEvent
                      label={t("admin.cancelled")}
                      date={selectedShipment.cancelledAt}
                      icon={XCircle}
                      isLast
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-row flex-wrap gap-2 pt-2 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditDialog(selectedShipment)}
                  data-testid="button-detail-edit"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  {t("admin.editShipment")}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => openDeleteDialog(selectedShipment)}
                  data-testid="button-detail-delete"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {t("admin.deleteShipment")}
                </Button>
              </div>

              {selectedShipment.status !== "completed" && selectedShipment.status !== "cancelled" && (
                <div className="flex flex-row flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionShipment(selectedShipment);
                      setActionDialog("assign");
                    }}
                    data-testid="button-detail-assign"
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    {t("admin.assignDriver")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkDelivered(selectedShipment)}
                    disabled={updateMutation.isPending}
                    data-testid="button-detail-delivered"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {t("admin.markDelivered")}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setActionShipment(selectedShipment);
                      setActionDialog("cancel");
                    }}
                    data-testid="button-detail-cancel"
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    {t("admin.cancelShipment")}
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog === "assign"} onOpenChange={(open) => !open && setActionDialog(null)}>
        <DialogContent data-testid="dialog-assign-driver">
          <DialogHeader>
            <DialogTitle>{t("admin.assignDriver")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("admin.assignDriverDesc")} #{actionShipment?.id}.
            </p>
            <Input
              type="number"
              placeholder={t("admin.driverIdPlaceholder")}
              value={assignDriverId}
              onChange={(e) => setAssignDriverId(e.target.value)}
              data-testid="input-assign-driver-id"
            />
            <div className="flex flex-row flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setActionDialog(null)} data-testid="button-assign-cancel">
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleAssignDriver}
                disabled={!assignDriverId || updateMutation.isPending}
                data-testid="button-assign-confirm"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                {t("admin.assign")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog === "cancel"} onOpenChange={(open) => !open && setActionDialog(null)}>
        <DialogContent data-testid="dialog-cancel-shipment">
          <DialogHeader>
            <DialogTitle>{t("admin.cancelShipmentTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("admin.cancelReason")} #{actionShipment?.id}.
            </p>
            <Input
              placeholder={t("admin.cancelReason")}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              data-testid="input-cancel-reason"
            />
            <div className="flex flex-row flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setActionDialog(null)} data-testid="button-cancel-dismiss">
                {t("admin.goBack")}
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancelShipment}
                disabled={updateMutation.isPending}
                data-testid="button-cancel-confirm"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                {t("admin.cancelShipment")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-edit-shipment">
          <DialogHeader>
            <DialogTitle>{t("admin.editShipment")} #{editShipment?.id}</DialogTitle>
            <DialogDescription>{t("admin.editShipmentDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("admin.status")}</Label>
              <Select value={editForm.status} onValueChange={(val) => setEditForm(prev => ({ ...prev, status: val }))}>
                <SelectTrigger data-testid="select-edit-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.pickup")}</Label>
              <Input
                value={editForm.pickupAddress}
                onChange={(e) => setEditForm(prev => ({ ...prev, pickupAddress: e.target.value }))}
                data-testid="input-edit-pickup"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.dropoff")}</Label>
              <Input
                value={editForm.dropoffAddress}
                onChange={(e) => setEditForm(prev => ({ ...prev, dropoffAddress: e.target.value }))}
                data-testid="input-edit-dropoff"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.price")} (cents)</Label>
              <Input
                type="number"
                value={editForm.price}
                onChange={(e) => setEditForm(prev => ({ ...prev, price: e.target.value }))}
                data-testid="input-edit-price"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("booking.description") || "Description"}</Label>
              <Textarea
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                data-testid="input-edit-description"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("booking.deliveryNotes") || "Delivery Notes"}</Label>
              <Textarea
                value={editForm.deliveryNotes}
                onChange={(e) => setEditForm(prev => ({ ...prev, deliveryNotes: e.target.value }))}
                data-testid="input-edit-notes"
              />
            </div>
            <div className="flex flex-row flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)} data-testid="button-edit-cancel">
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleEditSave}
                disabled={updateMutation.isPending}
                data-testid="button-edit-save"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                <Save className="h-4 w-4 mr-1" />
                {t("common.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-shipment">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.deleteShipment")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.deleteConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-delete-confirm"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
