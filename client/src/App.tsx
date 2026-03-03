import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navigation } from "@/components/Navigation";
import { AuthWrapper } from "@/pages/AuthWrapper";
import { AdminGuard } from "@/components/AdminGuard";

import Landing from "@/pages/Landing";
import CustomerDashboard from "@/pages/CustomerDashboard";
import DriverDashboard from "@/pages/DriverDashboard";
import DriverDocuments from "@/pages/DriverDocuments";
import DriverEarnings from "@/pages/DriverEarnings";
import AvailableJobs from "@/pages/AvailableJobs";
import BookMove from "@/pages/BookMove";
import TrackMove from "@/pages/TrackMove";
import BecomeDriver from "@/pages/BecomeDriver";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminShipments from "@/pages/AdminShipments";
import AdminPricing from "@/pages/AdminPricing";
import AdminCountries from "@/pages/AdminCountries";
import AdminInvitations from "@/pages/AdminInvitations";
import AdminLogin from "@/pages/AdminLogin";
import AdminUsers from "@/pages/AdminUsers";
import AdminDrivers from "@/pages/AdminDrivers";
import AdminFinance from "@/pages/AdminFinance";
import AdminReports from "@/pages/AdminReports";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import DriverLogin from "@/pages/DriverLogin";
import DriverRegister from "@/pages/DriverRegister";
import DriverOnboarding from "@/pages/DriverOnboarding";
import ProfileSettings from "@/pages/ProfileSettings";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/use-auth";
import { initCurrencyDetection, onCurrencyDetected } from "@/lib/currency";
import { updateLocaleFromDetectedCountry } from "@/lib/i18n";
import { useEffect } from "react";

import vehicleMotorcycleImg from "@assets/images/vehicle-motorcycle.png";
import vehicleSedanImg from "@assets/images/vehicle-sedan.png";
import vehicleMinivanImg from "@assets/images/vehicle-minivan.png";
import vehiclePanelvanImg from "@assets/images/vehicle-panelvan.png";
import vehicleRefrigeratedImg from "@assets/images/vehicle-refrigerated.png";
import vehicleLightTruckImg from "@assets/images/vehicle-light-truck.png";
import vehicleMediumTruckImg from "@assets/images/vehicle-medium-truck.png";
import vehicleHeavyTruckImg from "@assets/images/vehicle-heavy-truck.png";
import vehicleFreezerImg from "@assets/images/vehicle-freezer.png";

const vehicleImages = [
  vehicleMotorcycleImg, vehicleSedanImg, vehicleMinivanImg,
  vehiclePanelvanImg, vehicleRefrigeratedImg, vehicleLightTruckImg,
  vehicleMediumTruckImg, vehicleHeavyTruckImg, vehicleFreezerImg,
];

vehicleImages.forEach((src) => {
  const img = new Image();
  img.src = src;
});

function Router() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      {user && <Navigation />}
      
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/login-driver" component={DriverLogin} />
        <Route path="/register-driver" component={DriverRegister} />
        <Route path="/driver-onboarding">
          <AuthWrapper>
            <DriverOnboarding />
          </AuthWrapper>
        </Route>
        <Route path="/admin/login" component={AdminLogin} />
        
        <Route path="/profile">
          <AuthWrapper>
            <ProfileSettings />
          </AuthWrapper>
        </Route>
        
        <Route path="/dashboard" component={CustomerDashboard} />
        
        <Route path="/book" component={BookMove} />

        <Route path="/driver-dashboard">
          <AuthWrapper>
            <DriverDashboard />
          </AuthWrapper>
        </Route>

        <Route path="/driver">
          <AuthWrapper>
            <DriverDashboard />
          </AuthWrapper>
        </Route>

        <Route path="/driver/documents">
          <AuthWrapper>
            <DriverDocuments />
          </AuthWrapper>
        </Route>

        <Route path="/driver/earnings">
          <AuthWrapper>
            <DriverEarnings />
          </AuthWrapper>
        </Route>

        <Route path="/available-jobs">
          <AuthWrapper>
            <AvailableJobs />
          </AuthWrapper>
        </Route>

        <Route path="/track/:id" component={TrackMove} />

        <Route path="/become-driver">
          <AuthWrapper>
            <BecomeDriver />
          </AuthWrapper>
        </Route>

        <Route path="/admin">
          <AuthWrapper>
            <AdminGuard>
              <AdminDashboard />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/shipments">
          <AuthWrapper>
            <AdminGuard>
              <AdminShipments />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/pricing">
          <AuthWrapper>
            <AdminGuard>
              <AdminPricing />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/countries">
          <AuthWrapper>
            <AdminGuard>
              <AdminCountries />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/invitations">
          <AuthWrapper>
            <AdminGuard>
              <AdminInvitations />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/users">
          <AuthWrapper>
            <AdminGuard>
              <AdminUsers />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/drivers">
          <AuthWrapper>
            <AdminGuard>
              <AdminDrivers />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/finance">
          <AuthWrapper>
            <AdminGuard>
              <AdminFinance />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route path="/admin/reports">
          <AuthWrapper>
            <AdminGuard>
              <AdminReports />
            </AdminGuard>
          </AuthWrapper>
        </Route>

        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  useEffect(() => {
    initCurrencyDetection();
    onCurrencyDetected(updateLocaleFromDetectedCountry);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
