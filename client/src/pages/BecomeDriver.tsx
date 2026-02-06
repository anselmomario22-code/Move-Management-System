import { useState } from "react";
import { useProfile } from "@/hooks/use-profiles";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Truck, FileText, CheckCircle, Clock, ArrowLeft, AlertCircle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { tVehicleName, tVehicleDesc } from "@/lib/i18n";

export default function BecomeDriver() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: vehicleTypes } = useVehicleTypes();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [formData, setFormData] = useState({
    vehicleTypeId: "",
    licensePlate: "",
    driverLicenseUrl: "",
    vehicleRegistrationUrl: "",
    insuranceUrl: "",
    profilePhotoUrl: "",
  });

  const applyAsDriver = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiRequest(
        api.profiles.applyAsDriver.method,
        api.profiles.applyAsDriver.path,
        { ...data, vehicleTypeId: parseInt(data.vehicleTypeId) }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: "Application Submitted!",
        description: "Your driver application is pending review. We'll notify you once approved.",
      });
      setLocation("/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Application Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  if (profileLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  // Already a driver
  if (profile?.role === 'driver') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">You're Already a Driver!</h2>
            <p className="text-muted-foreground mb-4">
              You registered as a driver when you first signed up.
            </p>
            <Link href="/driver">
              <Button data-testid="button-go-driver">Go to Driver Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Already has pending application
  if (profile?.driverApplicationDate && profile?.verificationStatus === 'pending') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <Clock className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Application Under Review</h2>
            <p className="text-muted-foreground mb-4">
              Your driver application is being reviewed. This usually takes 24-48 hours.
            </p>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-go-dashboard">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Already approved as driver
  if (profile?.canBeDriver && profile?.verificationStatus === 'approved') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">You're Approved as a Driver!</h2>
            <p className="text-muted-foreground mb-4">
              You can now switch to driver mode from the navigation menu.
            </p>
            <Link href="/dashboard">
              <Button data-testid="button-go-dashboard">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Application was rejected
  if (profile?.driverApplicationDate && profile?.verificationStatus === 'rejected') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Application Not Approved</h2>
            <p className="text-muted-foreground mb-4">
              {profile?.verificationNotes || "Your driver application was not approved. Please contact support for more information."}
            </p>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-go-dashboard">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.vehicleTypeId || !formData.licensePlate) {
      toast({
        title: "Missing Information",
        description: "Please select a vehicle type and enter your license plate.",
        variant: "destructive",
      });
      return;
    }

    applyAsDriver.mutate(formData);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Become a Driver</h1>
          <p className="text-muted-foreground text-sm">Start earning by completing moves</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            Driver Application
          </CardTitle>
          <CardDescription>
            Fill out the form below to apply as a driver. Once approved, you can switch between customer and driver modes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>Vehicle Type *</Label>
              <Select 
                value={formData.vehicleTypeId} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, vehicleTypeId: v }))}
              >
                <SelectTrigger data-testid="select-vehicle-type">
                  <SelectValue placeholder="Select your vehicle type" />
                </SelectTrigger>
                <SelectContent>
                  {vehicleTypes?.map((vt) => (
                    <SelectItem key={vt.id} value={vt.id.toString()}>
                      {tVehicleName(vt.type)} - {tVehicleDesc(vt.type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>License Plate *</Label>
              <Input
                placeholder="Enter your vehicle license plate"
                value={formData.licensePlate}
                onChange={(e) => setFormData(prev => ({ ...prev, licensePlate: e.target.value }))}
                data-testid="input-license-plate"
              />
            </div>

            <div className="border-t pt-6">
              <h3 className="font-medium mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Documents (Optional - can be uploaded later)
              </h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Driver's License URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.driverLicenseUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, driverLicenseUrl: e.target.value }))}
                    data-testid="input-driver-license"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Vehicle Registration URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.vehicleRegistrationUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicleRegistrationUrl: e.target.value }))}
                    data-testid="input-vehicle-registration"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Insurance Certificate URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.insuranceUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, insuranceUrl: e.target.value }))}
                    data-testid="input-insurance"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Profile Photo URL</Label>
                  <Input
                    placeholder="https://..."
                    value={formData.profilePhotoUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, profilePhotoUrl: e.target.value }))}
                    data-testid="input-profile-photo"
                  />
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full" 
              disabled={applyAsDriver.isPending}
              data-testid="button-submit-application"
            >
              {applyAsDriver.isPending ? "Submitting..." : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
