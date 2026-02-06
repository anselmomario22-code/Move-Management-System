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
import AdminSetup from "@/pages/AdminSetup";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/use-auth";

function Router() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      {user && <Navigation />}
      
      <Switch>
        <Route path="/" component={Landing} />
        
        <Route path="/dashboard">
          <AuthWrapper>
            <CustomerDashboard />
          </AuthWrapper>
        </Route>
        
        <Route path="/book">
          <AuthWrapper>
            <BookMove />
          </AuthWrapper>
        </Route>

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

        <Route path="/track/:id">
          <AuthWrapper>
            <TrackMove />
          </AuthWrapper>
        </Route>

        <Route path="/become-driver">
          <AuthWrapper>
            <BecomeDriver />
          </AuthWrapper>
        </Route>

        <Route path="/admin/setup" component={AdminSetup} />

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

        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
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
