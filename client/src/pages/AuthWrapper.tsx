import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import Onboarding from "./Onboarding";
import { useEffect } from "react";

// This component acts as a gatekeeper for protected routes
// It handles:
// 1. Loading states
// 2. Redirects for unauthenticated users
// 3. Onboarding for users without profiles
// 4. Role-based redirects if user tries to access root
export function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && !user) {
      window.location.href = "/"; // Send to landing page if not logged in
    }
  }, [authLoading, user]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // If user is logged in but has no profile, force Onboarding
  if (user && !profile) {
    return <Onboarding />;
  }

  // If user is at root but logged in, redirect to dashboard based on role
  if (location === "/" && profile) {
    if (profile.role === "customer") setLocation("/dashboard");
    if (profile.role === "driver") setLocation("/driver-dashboard");
    return null;
  }

  return <>{children}</>;
}
