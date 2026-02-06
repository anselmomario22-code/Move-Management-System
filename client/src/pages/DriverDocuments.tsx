import { useState, useRef, useCallback } from "react";
import { useProfile } from "@/hooks/use-profiles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { FileText, Upload, CheckCircle, Clock, XCircle, ArrowLeft, Camera, Car, Shield, AlertCircle, Loader2, Sparkles, Image as ImageIcon, X, Pencil } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const verificationStatusConfig = {
  pending: { label: "Pending Review", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: Clock },
  approved: { label: "Verified", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: XCircle },
};

interface OcrResult {
  extracted: {
    licenseNumber?: string;
    plateNumber?: string;
    driverName?: string;
  };
  rawText: string;
  fileUrl: string;
}

interface DocumentUploadState {
  file: File | null;
  previewUrl: string | null;
  uploadedUrl: string | null;
  isUploading: boolean;
  ocrResult: OcrResult | null;
  isProcessingOcr: boolean;
}

const initialDocState: DocumentUploadState = {
  file: null,
  previewUrl: null,
  uploadedUrl: null,
  isUploading: false,
  ocrResult: null,
  isProcessingOcr: false,
};

function DocumentUploadCard({
  label,
  description,
  icon: Icon,
  currentUrl,
  state,
  onFileSelect,
  onRemove,
  onRunOcr,
  onValidationError,
  showOcr,
  testIdPrefix,
}: {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  currentUrl?: string | null;
  state: DocumentUploadState;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  onRunOcr?: () => void;
  onValidationError: (msg: string) => void;
  showOcr?: boolean;
  testIdPrefix: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onValidationError("Please select an image file (JPEG, PNG, WebP, or GIF).");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      onValidationError("File is too large. Maximum size is 5 MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    onFileSelect(file);
  };

  const displayUrl = state.previewUrl || currentUrl;
  const hasNewFile = !!state.file;

  return (
    <div className="border rounded-md p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium text-sm">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {currentUrl && !hasNewFile && (
            <Badge variant="outline" className="text-xs">
              <CheckCircle className="w-3 h-3 mr-1" />
              Uploaded
            </Badge>
          )}
          {hasNewFile && (
            <Badge variant="outline" className="text-xs">
              <ImageIcon className="w-3 h-3 mr-1" />
              New File
            </Badge>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{description}</p>

      {displayUrl && (
        <div className="relative group">
          <img
            src={displayUrl}
            alt={label}
            className="w-full max-h-48 object-contain rounded-md border bg-muted/30"
            data-testid={`img-preview-${testIdPrefix}`}
          />
          {hasNewFile && (
            <Button
              size="icon"
              variant="destructive"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={onRemove}
              data-testid={`button-remove-${testIdPrefix}`}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif"
          className="hidden"
          onChange={handleChange}
          data-testid={`input-file-${testIdPrefix}`}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={state.isUploading || state.isProcessingOcr}
          data-testid={`button-upload-${testIdPrefix}`}
        >
          {state.isUploading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Upload className="w-4 h-4 mr-2" />
          )}
          {hasNewFile ? "Change File" : "Choose File"}
        </Button>

        {showOcr && hasNewFile && onRunOcr && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRunOcr}
            disabled={state.isProcessingOcr || state.isUploading}
            data-testid={`button-ocr-${testIdPrefix}`}
          >
            {state.isProcessingOcr ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            {state.isProcessingOcr ? "Extracting..." : "Auto-Extract Info"}
          </Button>
        )}
      </div>

      {state.ocrResult && (
        <div className="bg-muted/50 rounded-md p-3 space-y-1 text-xs">
          <p className="font-medium text-sm flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Extracted Information
          </p>
          {state.ocrResult.extracted.licenseNumber && (
            <p>License #: <span className="font-mono font-medium">{state.ocrResult.extracted.licenseNumber}</span></p>
          )}
          {state.ocrResult.extracted.plateNumber && (
            <p>Plate: <span className="font-mono font-medium">{state.ocrResult.extracted.plateNumber}</span></p>
          )}
          {state.ocrResult.extracted.driverName && (
            <p>Name: <span className="font-medium">{state.ocrResult.extracted.driverName}</span></p>
          )}
          {!state.ocrResult.extracted.licenseNumber && !state.ocrResult.extracted.plateNumber && !state.ocrResult.extracted.driverName && (
            <p className="text-muted-foreground">No structured data could be auto-extracted. You can enter the info manually below.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function DriverDocuments() {
  const { data: profile, isLoading } = useProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [docStates, setDocStates] = useState<Record<string, DocumentUploadState>>({
    driverLicense: { ...initialDocState },
    vehicleRegistration: { ...initialDocState },
    insurance: { ...initialDocState },
    profilePhoto: { ...initialDocState },
  });

  const [extractedFields, setExtractedFields] = useState({
    licenseNumber: "",
    plateNumber: "",
    driverName: "",
  });

  const updateDocState = (key: string, update: Partial<DocumentUploadState>) => {
    setDocStates(prev => ({
      ...prev,
      [key]: { ...prev[key], ...update },
    }));
  };

  const handleFileSelect = (key: string, file: File) => {
    const previewUrl = URL.createObjectURL(file);
    updateDocState(key, { file, previewUrl, ocrResult: null });
  };

  const handleRemoveFile = (key: string) => {
    const state = docStates[key];
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    updateDocState(key, { ...initialDocState });
  };

  const handleValidationError = useCallback((msg: string) => {
    toast({ title: "Invalid file", description: msg, variant: "destructive" });
  }, [toast]);

  const runOcr = async (key: string) => {
    const state = docStates[key];
    if (!state.file) return;

    updateDocState(key, { isProcessingOcr: true });

    try {
      const formData = new FormData();
      formData.append("file", state.file);

      const response = await fetch("/api/ocr/extract", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("OCR processing failed");
      }

      const result: OcrResult = await response.json();
      updateDocState(key, { ocrResult: result, uploadedUrl: result.fileUrl, isProcessingOcr: false });

      if (result.extracted.licenseNumber || result.extracted.plateNumber || result.extracted.driverName) {
        setExtractedFields(prev => ({
          licenseNumber: result.extracted.licenseNumber || prev.licenseNumber,
          plateNumber: result.extracted.plateNumber || prev.plateNumber,
          driverName: result.extracted.driverName || prev.driverName,
        }));
        toast({
          title: "Information extracted",
          description: "We found some data in your document. Review the auto-filled fields below.",
        });
      } else {
        toast({
          title: "No data found",
          description: "We couldn't automatically extract information. Please fill in the fields manually.",
        });
      }
    } catch (err) {
      updateDocState(key, { isProcessingOcr: false });
      toast({
        title: "Extraction failed",
        description: "Could not process the document. Please try a clearer photo or fill in manually.",
        variant: "destructive",
      });
    }
  };

  const uploadFileToServer = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    });

    if (!response.ok) throw new Error("Upload failed");
    const { url } = await response.json();
    return url;
  };

  const updateDocuments = useMutation({
    mutationFn: async (data: Record<string, string>) => {
      return apiRequest(
        api.profiles.uploadDocuments.method,
        api.profiles.uploadDocuments.path,
        data
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
    },
  });

  const handleSave = async () => {
    const updates: Record<string, string> = {};

    try {
      for (const [key, state] of Object.entries(docStates)) {
        if (state.file) {
          if (state.uploadedUrl) {
            const fieldKey = key === "driverLicense" ? "driverLicenseUrl"
              : key === "vehicleRegistration" ? "vehicleRegistrationUrl"
              : key === "insurance" ? "insuranceUrl"
              : "profilePhotoUrl";
            updates[fieldKey] = state.uploadedUrl;
          } else {
            updateDocState(key, { isUploading: true });
            const url = await uploadFileToServer(state.file);
            updateDocState(key, { isUploading: false, uploadedUrl: url });
            const fieldKey = key === "driverLicense" ? "driverLicenseUrl"
              : key === "vehicleRegistration" ? "vehicleRegistrationUrl"
              : key === "insurance" ? "insuranceUrl"
              : "profilePhotoUrl";
            updates[fieldKey] = url;
          }
        }
      }

      if (Object.keys(updates).length === 0) {
        toast({
          title: "No changes",
          description: "Please select at least one document to upload.",
          variant: "destructive",
        });
        return;
      }

      updateDocuments.mutate(updates, {
        onSuccess: () => {
          toast({
            title: "Documents saved",
            description: "Your documents have been submitted for review.",
          });
          setDocStates({
            driverLicense: { ...initialDocState },
            vehicleRegistration: { ...initialDocState },
            insurance: { ...initialDocState },
            profilePhoto: { ...initialDocState },
          });
        },
        onError: (error) => {
          toast({
            title: "Failed to save",
            description: error instanceof Error ? error.message : "Please try again.",
            variant: "destructive",
          });
        },
      });
    } catch {
      Object.keys(docStates).forEach(key => updateDocState(key, { isUploading: false }));
      toast({
        title: "Upload failed",
        description: "Could not upload one or more files. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isDriverOrApplying = profile?.role === 'driver' ||
    profile?.activeRole === 'driver' ||
    profile?.driverApplicationDate;

  if (!isLoading && profile && !isDriverOrApplying) {
    const effectiveRole = profile.activeRole || profile.role;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Driver Access Only</h2>
            <p className="text-muted-foreground mb-4">
              Document verification is only available for drivers.
            </p>
            <Link href={effectiveRole === 'customer' ? '/dashboard' : '/'}>
              <Button data-testid="button-go-back">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded-md" />
        </div>
      </div>
    );
  }

  const status = (profile?.verificationStatus as keyof typeof verificationStatusConfig) || "pending";
  const statusConfig = verificationStatusConfig[status];
  const StatusIcon = statusConfig.icon;

  const anyUploading = Object.values(docStates).some(s => s.isUploading);
  const anyProcessing = Object.values(docStates).some(s => s.isProcessingOcr);
  const hasAnyFile = Object.values(docStates).some(s => s.file !== null);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/driver">
          <Button variant="ghost" size="icon" data-testid="button-back-driver">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Driver Verification</h1>
          <p className="text-muted-foreground text-sm">Upload your documents to start accepting jobs</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-lg">Verification Status</CardTitle>
            <Badge className={statusConfig.color}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {statusConfig.label}
            </Badge>
          </div>
          <CardDescription>
            {status === "pending" && "Submit your documents below. Verification usually takes 24-48 hours."}
            {status === "approved" && "You're verified and can accept jobs!"}
            {status === "rejected" && (profile?.verificationNotes || "Please resubmit your documents.")}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Upload Documents</CardTitle>
          <CardDescription>
            Take a clear photo or upload an image of each document. Our system can auto-extract license and plate numbers from your driver's license and vehicle registration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <DocumentUploadCard
            label="Driver's License"
            description="Clear photo of your valid driver's license (front). We'll try to auto-extract your license number and name."
            icon={FileText}
            currentUrl={profile?.driverLicenseUrl}
            state={docStates.driverLicense}
            onFileSelect={(f) => handleFileSelect("driverLicense", f)}
            onRemove={() => handleRemoveFile("driverLicense")}
            onRunOcr={() => runOcr("driverLicense")}
            onValidationError={handleValidationError}
            showOcr
            testIdPrefix="driver-license"
          />

          <DocumentUploadCard
            label="Vehicle Registration"
            description="Vehicle registration document or certificate. We'll try to auto-extract the plate number."
            icon={Car}
            currentUrl={profile?.vehicleRegistrationUrl}
            state={docStates.vehicleRegistration}
            onFileSelect={(f) => handleFileSelect("vehicleRegistration", f)}
            onRemove={() => handleRemoveFile("vehicleRegistration")}
            onRunOcr={() => runOcr("vehicleRegistration")}
            onValidationError={handleValidationError}
            showOcr
            testIdPrefix="vehicle-registration"
          />

          <DocumentUploadCard
            label="Insurance Certificate"
            description="Valid vehicle insurance document"
            icon={Shield}
            currentUrl={profile?.insuranceUrl}
            state={docStates.insurance}
            onFileSelect={(f) => handleFileSelect("insurance", f)}
            onRemove={() => handleRemoveFile("insurance")}
            onValidationError={handleValidationError}
            testIdPrefix="insurance"
          />

          <DocumentUploadCard
            label="Profile Photo"
            description="Clear headshot photo for your driver profile"
            icon={Camera}
            currentUrl={profile?.profilePhotoUrl}
            state={docStates.profilePhoto}
            onFileSelect={(f) => handleFileSelect("profilePhoto", f)}
            onRemove={() => handleRemoveFile("profilePhoto")}
            onValidationError={handleValidationError}
            testIdPrefix="profile-photo"
          />
        </CardContent>
      </Card>

      <Card className="border-primary/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Pencil className="w-4 h-4 text-primary" />
            Document Information
          </CardTitle>
          <CardDescription>
            Type your document details below. You can also use the "Auto-Extract" button above to fill these from a photo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="licenseNumber">License Number (CNH)</Label>
            <Input
              id="licenseNumber"
              placeholder="Type your license number here..."
              value={extractedFields.licenseNumber}
              onChange={(e) => setExtractedFields(prev => ({ ...prev, licenseNumber: e.target.value }))}
              data-testid="input-license-number"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plateNumber">Vehicle Plate Number</Label>
            <Input
              id="plateNumber"
              placeholder="e.g. ABC-1234 or ABC1D23"
              value={extractedFields.plateNumber}
              onChange={(e) => setExtractedFields(prev => ({ ...prev, plateNumber: e.target.value }))}
              data-testid="input-plate-number"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="driverName">Driver Name (as on license)</Label>
            <Input
              id="driverName"
              placeholder="Full name as it appears on your license"
              value={extractedFields.driverName}
              onChange={(e) => setExtractedFields(prev => ({ ...prev, driverName: e.target.value }))}
              data-testid="input-driver-name"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleSave}
        disabled={updateDocuments.isPending || anyUploading || anyProcessing || !hasAnyFile}
        className="w-full"
        data-testid="button-save-documents"
      >
        {(updateDocuments.isPending || anyUploading) ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Upload className="w-4 h-4 mr-2" />
        )}
        {anyUploading ? "Uploading..." : updateDocuments.isPending ? "Saving..." : "Save & Submit for Review"}
      </Button>
    </div>
  );
}
