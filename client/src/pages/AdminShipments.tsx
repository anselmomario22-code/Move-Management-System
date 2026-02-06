import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { tVehicleName } from "@/lib/i18n";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
} from "lucide-react";

type ShipmentStatus = "pending" | "accepted" | "in_progress" | "completed" | "cancelled";

const STATUS_OPTIONS: { value: ShipmentStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const statusBadgeVariant: Record<ShipmentStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  accepted: "default",
  in_progress: "outline",
  completed: "default",
  cancelled: "destructive",
};

const statusLabel: Record<ShipmentStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function getCustomerName(shipment: any): string {
  if (shipment.customer?.user) {
    const { firstName, lastName } = shipment.customer.user;
    return [firstName, lastName].filter(Boolean).join(" ") || "Unknown";
  }
  return "Unknown";
}

function getDriverName(shipment: any): string {
  if (shipment.driver?.user) {
    const { firstName, lastName } = shipment.driver.user;
    return [firstName, lastName].filter(Boolean).join(" ") || "Unassigned";
  }
  return "Unassigned";
}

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
      toast({ title: "Shipment updated", description: "The shipment has been updated successfully." });
      setDetailOpen(false);
      setActionDialog(null);
      setActionShipment(null);
      setCancelReason("");
      setAssignDriverId("");
    },
    onError: (error: Error) => {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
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
          Shipments Management
        </h1>
        <p className="text-muted-foreground mt-1">
          View and manage all shipments across the platform.
        </p>
      </div>

      <Card data-testid="card-filters">
        <CardContent className="p-4">
          <div className="flex flex-row flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">City</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Filter by city"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="pl-8 w-40"
                  data-testid="input-city-filter"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Date From</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-40"
                data-testid="input-date-from"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">Date To</label>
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
              Clear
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
              <p data-testid="text-no-shipments">No shipments found</p>
            </div>
          ) : (
            <Table data-testid="table-shipments">
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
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
                        {shipment.status !== "completed" && shipment.status !== "cancelled" && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => openAction("assign", shipment, e)}
                              data-testid={`button-assign-driver-${shipment.id}`}
                            >
                              <UserPlus className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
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
                              size="sm"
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
              Shipment #{selectedShipment?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedShipment && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-customer">
                    {getCustomerName(selectedShipment)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Driver</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-driver">
                    {getDriverName(selectedShipment)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Vehicle</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-vehicle">
                    {selectedShipment.vehicleType ? tVehicleName(selectedShipment.vehicleType.type) : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <StatusBadgeInline status={selectedShipment.status} />
                </div>
                <div>
                  <p className="text-muted-foreground">Price</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-price">
                    {selectedShipment.price != null ? formatCurrency(selectedShipment.price) : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium text-foreground" data-testid="text-detail-date">
                    {selectedShipment.createdAt
                      ? format(new Date(selectedShipment.createdAt), "MMM dd, yyyy HH:mm")
                      : "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground text-sm mb-1">Pickup</p>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-foreground" data-testid="text-detail-pickup">
                    {selectedShipment.pickupAddress || "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-muted-foreground text-sm mb-1">Dropoff</p>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-foreground" data-testid="text-detail-dropoff">
                    {selectedShipment.dropoffAddress || "N/A"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground mb-3">Timeline</p>
                <div data-testid="timeline-events">
                  <TimelineEvent
                    label="Created"
                    date={selectedShipment.createdAt}
                    icon={Clock}
                  />
                  <TimelineEvent
                    label="Accepted"
                    date={selectedShipment.acceptedAt}
                    icon={CheckCircle}
                  />
                  <TimelineEvent
                    label="In Transit"
                    date={selectedShipment.inTransitAt || selectedShipment.pickedUpAt}
                    icon={Truck}
                  />
                  <TimelineEvent
                    label="Completed"
                    date={selectedShipment.completedAt}
                    icon={CheckCircle}
                    isLast={!selectedShipment.cancelledAt}
                  />
                  {selectedShipment.cancelledAt && (
                    <TimelineEvent
                      label="Cancelled"
                      date={selectedShipment.cancelledAt}
                      icon={XCircle}
                      isLast
                    />
                  )}
                </div>
              </div>

              {selectedShipment.status !== "completed" && selectedShipment.status !== "cancelled" && (
                <div className="flex flex-row flex-wrap gap-2 pt-2 border-t">
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionShipment(selectedShipment);
                      setActionDialog("assign");
                    }}
                    data-testid="button-detail-assign"
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Assign Driver
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkDelivered(selectedShipment)}
                    disabled={updateMutation.isPending}
                    data-testid="button-detail-delivered"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Mark Delivered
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
                    Cancel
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
            <DialogTitle>Assign Driver</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Enter the driver profile ID to assign to shipment #{actionShipment?.id}.
            </p>
            <Input
              type="number"
              placeholder="Driver ID"
              value={assignDriverId}
              onChange={(e) => setAssignDriverId(e.target.value)}
              data-testid="input-assign-driver-id"
            />
            <div className="flex flex-row flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setActionDialog(null)} data-testid="button-assign-cancel">
                Cancel
              </Button>
              <Button
                onClick={handleAssignDriver}
                disabled={!assignDriverId || updateMutation.isPending}
                data-testid="button-assign-confirm"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog === "cancel"} onOpenChange={(open) => !open && setActionDialog(null)}>
        <DialogContent data-testid="dialog-cancel-shipment">
          <DialogHeader>
            <DialogTitle>Cancel Shipment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Provide a reason for cancelling shipment #{actionShipment?.id}.
            </p>
            <Input
              placeholder="Cancellation reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              data-testid="input-cancel-reason"
            />
            <div className="flex flex-row flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setActionDialog(null)} data-testid="button-cancel-dismiss">
                Go Back
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancelShipment}
                disabled={updateMutation.isPending}
                data-testid="button-cancel-confirm"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                Cancel Shipment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
