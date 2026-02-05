import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertProfileSchema } from "@shared/schema";
import { useCreateProfile } from "@/hooks/use-profiles";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Truck } from "lucide-react";

// Only allow required fields for onboarding
const onboardingSchema = insertProfileSchema.pick({ 
  role: true, 
  phone: true, 
  bio: true, 
  vehicleType: true 
});

type OnboardingForm = z.infer<typeof onboardingSchema>;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const createProfile = useCreateProfile();

  const form = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      role: "customer",
      phone: "",
      bio: "",
    },
  });

  const role = form.watch("role");

  const onSubmit = (data: OnboardingForm) => {
    createProfile.mutate(data, {
      onSuccess: () => {
        // Redirection handled by AuthWrapper in App.tsx
        // but as a fallback we can direct them based on role
        if (data.role === "customer") setLocation("/dashboard");
        else setLocation("/driver-dashboard");
      },
    });
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className="max-w-xl w-full border-border shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mx-auto mb-4">
            <User className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-display">Complete Your Profile</CardTitle>
          <CardDescription>Tell us how you'll be using Qmove</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>I want to be a...</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-4">
                        <div 
                          className={`
                            cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition-all
                            ${field.value === 'customer' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                          `}
                          onClick={() => field.onChange('customer')}
                        >
                          <User className="w-8 h-8 text-primary" />
                          <span className="font-semibold">Customer</span>
                        </div>
                        <div 
                          className={`
                            cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition-all
                            ${field.value === 'driver' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                          `}
                          onClick={() => field.onChange('driver')}
                        >
                          <Truck className="w-8 h-8 text-primary" />
                          <span className="font-semibold">Driver</span>
                        </div>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 (555) 000-0000" className="h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {role === "driver" && (
                <>
                  <FormField
                    control={form.control}
                    name="vehicleType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vehicle Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Select vehicle" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Van">Cargo Van</SelectItem>
                            <SelectItem value="Truck">Box Truck</SelectItem>
                            <SelectItem value="Pickup">Pickup Truck</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio / Experience</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Tell customers about your experience moving..." 
                            className="resize-none h-24"
                            {...field} 
                            value={field.value || ""} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <Button 
                type="submit" 
                className="w-full h-12 text-lg font-semibold shadow-lg hover:shadow-xl transition-all"
                disabled={createProfile.isPending}
              >
                {createProfile.isPending ? "Creating Profile..." : "Complete Setup"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
