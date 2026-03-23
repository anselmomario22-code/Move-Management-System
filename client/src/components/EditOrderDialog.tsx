import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Save } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import type { MoveWithDetails } from "@shared/schema";

interface EditOrderDialogProps {
  move: MoveWithDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditOrderDialog({ move, open, onOpenChange }: EditOrderDialogProps) {
  const { toast } = useToast();
  const { t } = useTranslation();

  const [description, setDescription] = useState(move.description || "");
  const [itemCount, setItemCount] = useState(move.itemCount || 1);
  const [requiresHelper, setRequiresHelper] = useState(move.requiresHelper || false);
  const [helpersCount, setHelpersCount] = useState(move.helpersCount || 1);
  const [receiverName, setReceiverName] = useState(move.receiverName || "");
  const [receiverPhone, setReceiverPhone] = useState(move.receiverPhone || "");
  const [receiverEmail, setReceiverEmail] = useState(move.receiverEmail || "");
  const [pickupDetails, setPickupDetails] = useState(move.pickupDetails || "");
  const [dropoffDetails, setDropoffDetails] = useState(move.dropoffDetails || "");
  const [deliveryNotes, setDeliveryNotes] = useState(move.deliveryNotes || "");

  useEffect(() => {
    if (open) {
      setDescription(move.description ?? "");
      setItemCount(move.itemCount ?? 1);
      setRequiresHelper(move.requiresHelper ?? false);
      setHelpersCount(move.helpersCount ?? 1);
      setReceiverName(move.receiverName ?? "");
      setReceiverPhone(move.receiverPhone ?? "");
      setReceiverEmail(move.receiverEmail ?? "");
      setPickupDetails(move.pickupDetails ?? "");
      setDropoffDetails(move.dropoffDetails ?? "");
      setDeliveryNotes(move.deliveryNotes ?? "");
    }
  }, [open, move]);

  const editMutation = useMutation({
    mutationFn: async (updates: Record<string, any>) => {
      const res = await apiRequest("PATCH", `/api/moves/${move.id}/edit`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/moves'] });
      onOpenChange(false);
      toast({
        title: t("editOrder.successTitle"),
        description: t("editOrder.successDescription"),
      });
    },
    onError: (error: any) => {
      const msg = error?.message || "";
      if (msg.includes("edit_window_expired")) {
        toast({
          title: t("editOrder.blockedTitle"),
          description: t("editOrder.blockedDescription"),
          variant: "destructive",
        });
        onOpenChange(false);
      } else {
        toast({
          title: t("common.error"),
          description: msg || t("toast.tryAgain"),
          variant: "destructive",
        });
      }
    },
  });

  const handleSave = () => {
    const updates: Record<string, any> = {};

    if (description !== (move.description ?? "")) updates.description = description;
    if (itemCount !== (move.itemCount ?? 1)) updates.itemCount = itemCount;
    const origRequiresHelper = move.requiresHelper ?? false;
    if (requiresHelper !== origRequiresHelper) {
      updates.requiresHelper = requiresHelper;
      updates.helpersCount = requiresHelper ? (helpersCount || 1) : 0;
    } else if (requiresHelper && helpersCount !== (move.helpersCount ?? 1)) {
      updates.helpersCount = helpersCount;
    }
    if (receiverName !== (move.receiverName ?? "")) updates.receiverName = receiverName || null;
    if (receiverPhone !== (move.receiverPhone ?? "")) updates.receiverPhone = receiverPhone || null;
    if (receiverEmail !== (move.receiverEmail ?? "")) updates.receiverEmail = receiverEmail || null;
    if (pickupDetails !== (move.pickupDetails ?? "")) updates.pickupDetails = pickupDetails || null;
    if (dropoffDetails !== (move.dropoffDetails ?? "")) updates.dropoffDetails = dropoffDetails || null;
    if (deliveryNotes !== (move.deliveryNotes ?? "")) updates.deliveryNotes = deliveryNotes || null;

    if (Object.keys(updates).length === 0) {
      toast({
        title: t("editOrder.noChanges"),
        description: t("editOrder.noChangesDesc"),
      });
      return;
    }

    editMutation.mutate(updates);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" data-testid="edit-order-dialog">
        <DialogHeader>
          <DialogTitle>{t("editOrder.title")}</DialogTitle>
          <DialogDescription>
            {t("editOrder.subtitle")} {move.orderNumber && `(${move.orderNumber})`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("editOrder.description")}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("editOrder.descriptionPlaceholder")}
              data-testid="input-edit-description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("editOrder.itemCount")}</Label>
              <Input
                type="number"
                min={1}
                value={itemCount}
                onChange={(e) => setItemCount(parseInt(e.target.value) || 1)}
                data-testid="input-edit-item-count"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 mt-6">
                <Checkbox
                  checked={requiresHelper}
                  onCheckedChange={(checked) => setRequiresHelper(!!checked)}
                  data-testid="checkbox-edit-helper"
                />
                <Label className="cursor-pointer">{t("editOrder.requiresHelper")}</Label>
              </div>
              {requiresHelper && (
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={helpersCount}
                  onChange={(e) => setHelpersCount(parseInt(e.target.value) || 1)}
                  data-testid="input-edit-helpers-count"
                />
              )}
            </div>
          </div>

          <div className="border-t border-border/50 pt-4">
            <Label className="text-sm font-semibold mb-3 block">{t("editOrder.pickupDetails")}</Label>
            <Input
              value={pickupDetails}
              onChange={(e) => setPickupDetails(e.target.value)}
              placeholder={t("editOrder.detailsPlaceholder")}
              data-testid="input-edit-pickup-details"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">{t("editOrder.dropoffDetails")}</Label>
            <Input
              value={dropoffDetails}
              onChange={(e) => setDropoffDetails(e.target.value)}
              placeholder={t("editOrder.detailsPlaceholder")}
              data-testid="input-edit-dropoff-details"
            />
          </div>

          <div className="border-t border-border/50 pt-4 space-y-3">
            <Label className="text-sm font-semibold">{t("editOrder.receiverInfo")}</Label>
            <Input
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder={t("editOrder.receiverName")}
              data-testid="input-edit-receiver-name"
            />
            <Input
              value={receiverPhone}
              onChange={(e) => setReceiverPhone(e.target.value)}
              placeholder={t("editOrder.receiverPhone")}
              data-testid="input-edit-receiver-phone"
            />
            <Input
              type="email"
              value={receiverEmail}
              onChange={(e) => setReceiverEmail(e.target.value)}
              placeholder={t("editOrder.receiverEmail")}
              data-testid="input-edit-receiver-email"
            />
          </div>

          <div className="space-y-2">
            <Label>{t("editOrder.deliveryNotes")}</Label>
            <Textarea
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder={t("editOrder.deliveryNotesPlaceholder")}
              data-testid="input-edit-delivery-notes"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-edit-cancel"
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={editMutation.isPending}
            data-testid="button-edit-save"
          >
            {editMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {t("editOrder.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
