import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { differenceInMinutes } from "date-fns";
import { MapPin, Calendar, Package, ArrowRight, Truck, Clock, User, Navigation, X, ExternalLink, CreditCard, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp, Camera, Route, Timer, Users, FileText, Ruler, Layers, Phone, Mail, Hash, Pencil, Info } from "lucide-react";
import { formatShortDate, formatDate } from "@/lib/date-format";
import { useLocation } from "wouter";
import type { MoveWithDetails } from "@shared/schema";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PaymentDialog } from "./PaymentDialog";
import { EditOrderDialog } from "./EditOrderDialog";
import { formatCurrency, getUserCurrencyCode } from "@/lib/currency";
import { useTranslation, tVehicleName } from "@/lib/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface MoveCardProps {
  move: MoveWithDetails;
  isDriverView?: boolean;
  onAction?: (id: number) => void;
  actionLabel?: string;
  actionVariant?: "default" | "secondary" | "destructive" | "outline";
  showTrack?: boolean;
  showEdit?: boolean;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  accepted: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-purple-100 text-purple-700 border-purple-200",
  completed: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

export function MoveCard({ move, isDriverView, onAction, actionLabel, actionVariant = "default", showTrack = false, showEdit = false }: MoveCardProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [editBlockedDialogOpen, setEditBlockedDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const displayDate = move.scheduledDate || move.createdAt;

  const { data: cancelPolicy } = useQuery<{ feePercentage: number; windowMinutes: number }>({
    queryKey: ['/api/settings/cancellation-policy'],
  });

  const statusLabels: Record<string, string> = {
    pending: t("status.pending"),
    accepted: t("status.accepted"),
    in_progress: t("status.inProgress"),
    completed: t("status.completed"),
    cancelled: t("status.cancelled"),
  };

  const customerName = move.customer?.user 
    ? `${move.customer.user.firstName || ''} ${move.customer.user.lastName || ''}`.trim() || t("moveCard.customer")
    : t("moveCard.customer");

  const canCancel = ['pending', 'accepted'].includes(move.status);
  
  const cancelFeePercent = cancelPolicy?.feePercentage ?? 5;
  const cancelWindowMinutes = cancelPolicy?.windowMinutes ?? 30;

  const minutesSinceCreation = move.createdAt 
    ? differenceInMinutes(new Date(), new Date(move.createdAt)) 
    : 0;
  const willChargeFee = minutesSinceCreation > cancelWindowMinutes;
  const feeAmount = willChargeFee ? Math.round((move.price || 0) * (cancelFeePercent / 100)) : 0;
  const refundAmount = (move.price || 0) - feeAmount;

  const isPaid = move.paymentStatus === 'completed';
  const showPayment = !isDriverView && move.status !== 'cancelled';

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/moves/${move.id}/cancel`);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/moves'] });
      setCancelDialogOpen(false);
      toast({ 
        title: t("moveCard.moveCancelled"), 
        description: data.feeApplied ? t("cancel.successFee") : t("cancel.successFree") 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: t("moveCard.cancelFailed"), 
        description: error.message || "",
        variant: "destructive"
      });
    },
  });

  const breakdown = move.priceBreakdown as any;

  return (
    <Card className="group overflow-hidden border-border/60 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-300" data-testid={`move-card-${move.id}`}>
      <CardHeader className="p-4 sm:p-5 bg-muted/20 border-b border-border/50 flex flex-row justify-between items-start space-y-0 gap-2">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className={`${statusColors[move.status] || statusColors.pending} capitalize font-semibold text-xs`}>
              {statusLabels[move.status] || move.status}
            </Badge>
            {!isDriverView && move.status !== 'cancelled' && (
              <Badge
                variant={isPaid ? "default" : "secondary"}
                className="text-[10px]"
                data-testid={`badge-payment-${move.id}`}
              >
                {isPaid ? t("moveCard.paid") : t("moveCard.unpaid")}
              </Badge>
            )}
          </div>
          {move.orderNumber && (
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground mt-1" data-testid={`text-order-number-${move.id}`}>
              <Hash className="w-3 h-3" />
              {move.orderNumber}
            </div>
          )}
          {displayDate && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
              <Clock className="w-3.5 h-3.5" />
              {move.isImmediate ? t("booking.asap") : formatShortDate(displayDate)}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-xl font-display font-bold text-primary" data-testid={`text-price-${move.id}`}>
            {formatCurrency(move.price, move.currency || getUserCurrencyCode())}
          </div>
          {move.vehicleType && (
            <div className="text-xs text-muted-foreground font-medium flex items-center justify-end gap-1">
              <Truck className="w-3 h-3" />
              {tVehicleName(move.vehicleType.type)}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="grid gap-3 relative">
          <div className="absolute left-[9px] top-2.5 bottom-2.5 w-0.5 bg-border -z-10" />
          
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 w-5 h-5 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{t("moveCard.pickupAt")}</div>
              <p className="font-medium text-foreground text-sm break-words" data-testid={`text-pickup-address-${move.id}`}>
                {move.pickupAddress}{move.pickupDetails ? `, ${move.pickupDetails}` : ""}
              </p>
              {move.pickupPostalCode && (
                <p className="text-xs text-muted-foreground">{t("moveCard.postalCode")}: {move.pickupPostalCode}</p>
              )}
            </div>
            {isDriverView && (move.status === 'accepted' || move.status === 'in_progress') && (
              <Button
                size="icon"
                variant="ghost"
                className="shrink-0"
                onClick={() => {
                  const coords = move.pickupLat && move.pickupLng 
                    ? `${move.pickupLat},${move.pickupLng}`
                    : encodeURIComponent(move.pickupAddress);
                  window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords}`, '_blank');
                }}
                data-testid={`button-navigate-pickup-${move.id}`}
              >
                <ExternalLink className="w-4 h-4 text-blue-600" />
              </Button>
            )}
          </div>

          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{t("moveCard.dropoffAt")}</div>
              <p className="font-medium text-foreground text-sm break-words" data-testid={`text-dropoff-address-${move.id}`}>
                {move.dropoffAddress}{move.dropoffDetails ? `, ${move.dropoffDetails}` : ""}
              </p>
              {move.dropoffPostalCode && (
                <p className="text-xs text-muted-foreground">{t("moveCard.postalCode")}: {move.dropoffPostalCode}</p>
              )}
            </div>
            {isDriverView && move.status === 'in_progress' && (
              <Button
                size="icon"
                variant="ghost"
                className="shrink-0"
                onClick={() => {
                  const coords = move.dropoffLat && move.dropoffLng 
                    ? `${move.dropoffLat},${move.dropoffLng}`
                    : encodeURIComponent(move.dropoffAddress);
                  window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords}`, '_blank');
                }}
                data-testid={`button-navigate-dropoff-${move.id}`}
              >
                <ExternalLink className="w-4 h-4 text-primary" />
              </Button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1">
              <Package className="w-3.5 h-3.5" />
              {move.itemCount || 1} {t("moveCard.items")}
            </div>
            {move.requiresHelper && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">+{move.helpersCount || 1} {t("booking.helpers")}</Badge>
            )}
            {isDriverView && move.distanceKm && (
              <div className="flex items-center gap-1">
                <Route className="w-3.5 h-3.5" />
                {move.distanceKm.toFixed(1)} km
              </div>
            )}
          </div>
          {isDriverView && (
            <div className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {customerName}
            </div>
          )}
        </div>

        <div className="pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-muted-foreground"
            onClick={() => setDetailsExpanded(!detailsExpanded)}
            data-testid={`button-toggle-details-${move.id}`}
          >
            {detailsExpanded ? (
              <>
                <ChevronUp className="w-4 h-4 mr-1" />
                {t("moveCard.hideDetails")}
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-1" />
                {t("moveCard.showDetails")}
              </>
            )}
          </Button>

          {detailsExpanded && (
            <div className="mt-3 space-y-3 text-sm" data-testid={`details-section-${move.id}`}>
              {move.description && (
                <div className="p-3 bg-muted/30 rounded-lg space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <FileText className="w-3.5 h-3.5" />
                    {t("moveCard.description")}
                  </div>
                  <p className="text-foreground text-sm">{move.description}</p>
                </div>
              )}

              {move.deliveryNotes && (
                <div className="p-3 bg-muted/30 rounded-lg space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <FileText className="w-3.5 h-3.5" />
                    {t("editOrder.deliveryNotes")}
                  </div>
                  <p className="text-foreground text-sm">{move.deliveryNotes}</p>
                </div>
              )}

              {move.cargoPhotoUrl && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Camera className="w-3.5 h-3.5" />
                    {t("moveCard.cargoPhoto")}
                  </div>
                  <img
                    src={move.cargoPhotoUrl}
                    alt={t("moveCard.cargoPhoto")}
                    className="w-full max-h-48 object-cover rounded-lg border border-border/50"
                    data-testid={`img-cargo-photo-${move.id}`}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {move.scheduledDate && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase">{t("moveCard.scheduledDate")}</div>
                    <p className="font-medium text-xs">{move.isImmediate ? t("booking.asap") : formatShortDate(move.scheduledDate)}</p>
                  </div>
                )}
                {move.estimatedMinutes && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <Timer className="w-3 h-3" />
                      {t("moveCard.estimatedTime")}
                    </div>
                    <p className="font-medium text-xs">{move.estimatedMinutes} min</p>
                  </div>
                )}
                {move.distanceKm && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <Ruler className="w-3 h-3" />
                      {t("moveCard.distance")}
                    </div>
                    <p className="font-medium text-xs">{move.distanceKm.toFixed(1)} km</p>
                  </div>
                )}
                {(move.floorsCount ?? 0) > 0 && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      {t("moveCard.floors")}
                    </div>
                    <p className="font-medium text-xs">{move.floorsCount}</p>
                  </div>
                )}
                {(move.helpersCount ?? 0) > 0 && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {t("moveCard.helpersNeeded")}
                    </div>
                    <p className="font-medium text-xs">{move.helpersCount}</p>
                  </div>
                )}
                {(move.extraStopsCount ?? 0) > 0 && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {t("moveCard.extraStops")}
                    </div>
                    <p className="font-medium text-xs">{move.extraStopsCount}</p>
                  </div>
                )}
                {(move.waitingMinutes ?? 0) > 0 && (
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <div className="text-[10px] text-muted-foreground font-medium uppercase flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t("moveCard.waitingTime")}
                    </div>
                    <p className="font-medium text-xs">{move.waitingMinutes} min</p>
                  </div>
                )}
              </div>

              {(move.pickupContactName || move.pickupContactPhone) && (
                <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg space-y-2">
                  <div className="text-[10px] text-green-700 dark:text-green-300 font-medium uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    {t("moveCard.pickupContact")}
                  </div>
                  {move.pickupContactName && (
                    <p className="text-sm font-medium text-foreground">{move.pickupContactName}</p>
                  )}
                  {move.pickupContactPhone && (
                    <a href={`tel:${move.pickupContactPhone}`} className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
                      <Phone className="w-3 h-3" />
                      {move.pickupContactPhone}
                    </a>
                  )}
                </div>
              )}

              {(move.receiverName || move.receiverPhone || move.receiverEmail) && (
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-2" data-testid={`receiver-info-${move.id}`}>
                  <div className="text-[10px] text-blue-700 dark:text-blue-300 font-medium uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    {t("moveCard.receiverContact")}
                  </div>
                  {move.receiverName && (
                    <p className="text-sm font-medium text-foreground" data-testid={`text-receiver-name-${move.id}`}>{move.receiverName}</p>
                  )}
                  <div className="flex flex-col gap-1">
                    {move.receiverPhone && (
                      <a href={`tel:${move.receiverPhone}`} className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400" data-testid={`link-receiver-phone-${move.id}`}>
                        <Phone className="w-3 h-3" />
                        {move.receiverPhone}
                      </a>
                    )}
                    {move.receiverEmail && (
                      <a href={`mailto:${move.receiverEmail}`} className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400" data-testid={`link-receiver-email-${move.id}`}>
                        <Mail className="w-3 h-3" />
                        {move.receiverEmail}
                      </a>
                    )}
                  </div>
                </div>
              )}

              {breakdown && (
                <div className="p-3 bg-muted/30 rounded-lg space-y-1.5">
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-2">{t("moveCard.priceBreakdown")}</div>
                  {breakdown.baseFare != null && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.baseFare")}</span>
                      <span>{formatCurrency(breakdown.baseFare, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.distanceCost != null && breakdown.distanceCost > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.distanceCost")}</span>
                      <span>{formatCurrency(breakdown.distanceCost, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.durationCost != null && breakdown.durationCost > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.durationCost")}</span>
                      <span>{formatCurrency(breakdown.durationCost, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.helpersCount > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.helpersCost")} (x{breakdown.helpersCount})</span>
                      <span>{formatCurrency(breakdown.helpersCost || 0, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.stairsCost > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.stairsCost")}</span>
                      <span>{formatCurrency(breakdown.stairsCost, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.extraStopsCost > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.extraStopsCost")}</span>
                      <span>{formatCurrency(breakdown.extraStopsCost, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  {breakdown.waitingCost > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("moveCard.waitingCost")}</span>
                      <span>{formatCurrency(breakdown.waitingCost, move.currency || getUserCurrencyCode())}</span>
                    </div>
                  )}
                  <div className="border-t border-border/50 pt-1.5 flex justify-between text-xs font-semibold">
                    <span>{t("moveCard.totalPrice")}</span>
                    <span className="text-primary">{formatCurrency(move.price, move.currency || getUserCurrencyCode())}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>

      {(onAction && actionLabel) || showTrack || canCancel || showPayment || (showEdit && canCancel) ? (
        <CardFooter className="p-4 sm:p-5 bg-muted/10 border-t border-border/50 gap-2 flex-wrap">
          {showEdit && canCancel && (
            <Button
              className="flex-1 font-semibold"
              variant="outline"
              onClick={() => {
                const editWindowMinutes = 30;
                const minSinceCreation = move.createdAt
                  ? differenceInMinutes(new Date(), new Date(move.createdAt))
                  : 0;
                if (minSinceCreation > editWindowMinutes) {
                  setEditBlockedDialogOpen(true);
                } else {
                  setEditDialogOpen(true);
                }
              }}
              data-testid={`button-edit-${move.id}`}
            >
              <Pencil className="w-4 h-4 mr-2" />
              {t("common.edit")}
            </Button>
          )}
          {showTrack && (move.status === 'accepted' || move.status === 'in_progress') && (
            <Button 
              className="flex-1 font-semibold"
              variant="outline"
              onClick={() => setLocation(`/track/${move.id}`)}
              data-testid={`button-track-${move.id}`}
            >
              <Navigation className="w-4 h-4 mr-2" />
              {t("moveCard.track")}
            </Button>
          )}
          {showPayment && (
            <Button
              className="flex-1 font-semibold"
              variant={isPaid ? "outline" : "default"}
              onClick={() => setPaymentOpen(true)}
              data-testid={`button-pay-${move.id}`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                  {t("moveCard.paid")}
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  {t("moveCard.pay")}
                </>
              )}
            </Button>
          )}
          {canCancel && !isDriverView && (
            <Button 
              className="flex-1 font-semibold"
              variant="destructive"
              onClick={() => setCancelDialogOpen(true)}
              data-testid={`button-cancel-${move.id}`}
            >
              <X className="w-4 h-4 mr-2" />
              {t("moveCard.cancelMove")}
            </Button>
          )}
          {onAction && actionLabel && (
            <Button 
              className="flex-1 font-semibold shadow-sm hover:shadow-md transition-all" 
              variant={actionVariant}
              onClick={() => onAction(move.id)}
              data-testid={`button-action-${move.id}`}
            >
              {actionLabel}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </CardFooter>
      ) : null}

      <PaymentDialog move={move} open={paymentOpen} onOpenChange={setPaymentOpen} />
      <EditOrderDialog move={move} open={editDialogOpen} onOpenChange={setEditDialogOpen} />

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent data-testid="cancel-confirmation-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {willChargeFee && <AlertTriangle className="w-5 h-5 text-amber-500" />}
              {t("cancel.confirmTitle")}
            </DialogTitle>
            <DialogDescription>
              {willChargeFee 
                ? t("cancel.feeWarning").replace("{minutes}", String(cancelWindowMinutes)).replace("{fee}", String(cancelFeePercent))
                : t("cancel.freeCancel").replace("{minutes}", String(cancelWindowMinutes))
              }
            </DialogDescription>
          </DialogHeader>

          {willChargeFee && (
            <div className="space-y-3 p-4 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">{t("cancel.originalPrice")}</span>
                <span className="font-medium">{formatCurrency(move.price || 0, move.currency || getUserCurrencyCode())}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-amber-700 dark:text-amber-400">
                <span>{t("cancel.feeLabel")} ({cancelFeePercent}%)</span>
                <span className="font-medium">-{formatCurrency(feeAmount, move.currency || getUserCurrencyCode())}</span>
              </div>
              <div className="border-t border-amber-200 dark:border-amber-700 pt-2 flex justify-between items-center">
                <span className="font-medium">{t("cancel.refundAmount")}</span>
                <span className="font-bold text-primary">{formatCurrency(refundAmount, move.currency || getUserCurrencyCode())}</span>
              </div>
            </div>
          )}

          {!willChargeFee && (
            <div className="p-4 rounded-md bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
              <p className="text-sm text-green-700 dark:text-green-400">
                {t("cancel.freeInfo")}
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
              data-testid="button-cancel-dialog-close"
            >
              {t("cancel.keepShipment")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              data-testid="button-confirm-cancel"
            >
              {cancelMutation.isPending ? t("moveCard.cancelling") : t("cancel.confirmCancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editBlockedDialogOpen} onOpenChange={setEditBlockedDialogOpen}>
        <DialogContent data-testid="edit-blocked-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-amber-500" />
              {t("editOrder.blockedTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("editOrder.blockedDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <p className="text-sm text-amber-700 dark:text-amber-400">
              {t("editOrder.blockedInfo")}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditBlockedDialogOpen(false)}
              data-testid="button-edit-blocked-close"
            >
              {t("common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
