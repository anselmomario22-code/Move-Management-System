import { useState } from "react";
import { useProfile, useUpdateProfile } from "@/hooks/use-profiles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { FileText, Upload, CheckCircle, Clock, XCircle, ArrowLeft, Camera, Car, Shield } from "lucide-react";
import { Link } from "wouter";

const verificationStatusConfig = {
  pending: { label: "Pending Review", color: "bg-amber-100 text-amber-700", icon: Clock },
  approved: { label: "Verified", color: "bg-green-100 text-green-700", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700", icon: XCircle },
};

export default function DriverDocuments() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  
  const [documents, setDocuments] = useState({
    driverLicenseUrl: "",
    vehicleRegistrationUrl: "",
    insuranceUrl: "",
    profilePhotoUrl: "",
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  const status = (profile?.verificationStatus as keyof typeof verificationStatusConfig) || "pending";
  const statusConfig = verificationStatusConfig[status];
  const StatusIcon = statusConfig.icon;

  const handleSave = () => {
    const updates: Record<string, string> = {};
    if (documents.driverLicenseUrl) updates.driverLicenseUrl = documents.driverLicenseUrl;
    if (documents.vehicleRegistrationUrl) updates.vehicleRegistrationUrl = documents.vehicleRegistrationUrl;
    if (documents.insuranceUrl) updates.insuranceUrl = documents.insuranceUrl;
    if (documents.profilePhotoUrl) updates.profilePhotoUrl = documents.profilePhotoUrl;

    if (Object.keys(updates).length === 0) {
      toast({ title: "No changes", description: "Please enter at least one document URL." });
      return;
    }

    updateProfile.mutate(updates, {
      onSuccess: () => {
        toast({ title: "Documents updated", description: "Your documents have been submitted for review." });
        setDocuments({ driverLicenseUrl: "", vehicleRegistrationUrl: "", insuranceUrl: "", profilePhotoUrl: "" });
      },
    });
  };

  const documentFields = [
    { 
      key: "driverLicenseUrl" as const, 
      label: "Driver's License", 
      icon: FileText,
      description: "Clear photo of your valid driver's license (front)",
      current: profile?.driverLicenseUrl,
    },
    { 
      key: "vehicleRegistrationUrl" as const, 
      label: "Vehicle Registration", 
      icon: Car,
      description: "Vehicle registration document or certificate",
      current: profile?.vehicleRegistrationUrl,
    },
    { 
      key: "insuranceUrl" as const, 
      label: "Insurance Certificate", 
      icon: Shield,
      description: "Valid vehicle insurance document",
      current: profile?.insuranceUrl,
    },
    { 
      key: "profilePhotoUrl" as const, 
      label: "Profile Photo", 
      icon: Camera,
      description: "Clear headshot photo for your driver profile",
      current: profile?.profilePhotoUrl,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/driver">
          <Button variant="ghost" size="icon">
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
          <div className="flex items-center justify-between">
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
          <CardTitle className="text-lg">Required Documents</CardTitle>
          <CardDescription>
            Enter the URL of your uploaded documents. You can use any image hosting service.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {documentFields.map((field) => {
            const Icon = field.icon;
            return (
              <div key={field.key} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-muted-foreground" />
                  <Label>{field.label}</Label>
                  {field.current && (
                    <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                      Uploaded
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{field.description}</p>
                <Input
                  placeholder={field.current || `Enter ${field.label.toLowerCase()} URL...`}
                  value={documents[field.key]}
                  onChange={(e) => setDocuments(prev => ({ ...prev, [field.key]: e.target.value }))}
                  data-testid={`input-${field.key}`}
                />
              </div>
            );
          })}

          <Button 
            onClick={handleSave} 
            disabled={updateProfile.isPending}
            className="w-full"
            data-testid="button-save-documents"
          >
            <Upload className="w-4 h-4 mr-2" />
            {updateProfile.isPending ? "Saving..." : "Save Documents"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
