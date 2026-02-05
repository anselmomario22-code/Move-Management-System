import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, CheckCircle, Loader2, PenTool } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProofOfDeliveryProps {
  moveId: number;
  onComplete?: () => void;
}

export function ProofOfDelivery({ moveId, onComplete }: ProofOfDeliveryProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const submitProof = useMutation({
    mutationFn: async (data: { proofPhotoUrl?: string; signatureUrl?: string; deliveryNotes?: string }) => {
      const response = await apiRequest("PATCH", `/api/moves/${moveId}/proof-of-delivery`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/moves'] });
      toast({
        title: "Proof submitted",
        description: "Delivery proof has been saved",
      });
      onComplete?.();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit proof",
        variant: "destructive",
      });
    }
  });

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x, y;
    
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x, y;
    
    if ('touches' in e) {
      e.preventDefault();
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignatureUrl(canvas.toDataURL());
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureUrl(null);
  };

  const handleSubmit = () => {
    submitProof.mutate({
      proofPhotoUrl: photoUrl || undefined,
      signatureUrl: signatureUrl || undefined,
      deliveryNotes: notes || undefined,
    });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-primary" />
          Proof of Delivery
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm font-medium mb-2 flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Delivery Photo
          </p>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoCapture}
            className="hidden"
          />
          {photoUrl ? (
            <div className="relative">
              <img 
                src={photoUrl} 
                alt="Delivery proof" 
                className="w-full h-40 object-cover rounded-lg border"
              />
              <Button
                variant="outline"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => {
                  setPhotoUrl(null);
                  if (photoInputRef.current) photoInputRef.current.value = '';
                }}
                data-testid="button-retake-photo"
              >
                Retake
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              className="w-full h-24 border-dashed"
              onClick={() => photoInputRef.current?.click()}
              data-testid="button-capture-photo"
            >
              <Camera className="w-6 h-6 mr-2" />
              Take Photo
            </Button>
          )}
        </div>

        <div>
          <p className="text-sm font-medium mb-2 flex items-center gap-2">
            <PenTool className="w-4 h-4" />
            Customer Signature
          </p>
          <div className="border rounded-lg bg-white relative">
            <canvas
              ref={canvasRef}
              width={300}
              height={150}
              className="w-full touch-none cursor-crosshair"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              data-testid="canvas-signature"
            />
            {signatureUrl && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-1 right-1"
                onClick={clearSignature}
                data-testid="button-clear-signature"
              >
                Clear
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">Sign with finger or mouse</p>
        </div>

        <div>
          <p className="text-sm font-medium mb-2">Delivery Notes (optional)</p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any notes about the delivery..."
            className="resize-none"
            data-testid="input-delivery-notes"
          />
        </div>

        <Button
          className="w-full"
          onClick={handleSubmit}
          disabled={submitProof.isPending}
          data-testid="button-submit-proof"
        >
          {submitProof.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 mr-2" />
              Submit Proof of Delivery
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
