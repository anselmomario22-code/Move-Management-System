import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useVehicleTypes } from "@/hooks/use-vehicle-types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Truck, ShieldCheck, Clock, DollarSign, ArrowRight, Bike, Car, Package, Zap, Users, MapPin, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import Onboarding from "./Onboarding";

const vehicleIcons: Record<string, any> = {
  motorcycle: Bike,
  sedan: Car,
  minivan: Truck,
  panelvan: Truck,
  light_truck: Truck,
  medium_truck: Truck,
  heavy_truck: Truck,
};

export default function Landing() {
  const { user, isLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: vehicleTypes } = useVehicleTypes();
  const [, setLocation] = useLocation();

  
  if (isLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user && !profile) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-background font-body selection:bg-primary/20">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/30">
        <header className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-2 rounded-xl shadow-lg shadow-primary/30">
              <Package className="w-6 h-6" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight">MAAV</span>
          </div>
          <div className="flex items-center gap-3">
            {user && profile ? (
              <Button 
                className="shadow-lg shadow-primary/25"
                onClick={() => setLocation(profile.role === "driver" ? "/driver" : "/dashboard")}
                data-testid="button-go-dashboard"
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button 
                  variant="ghost" 
                  className="font-medium"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-login"
                >
                  Login
                </Button>
                <Button 
                  className="shadow-lg shadow-primary/25"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-get-started"
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </header>

        <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 lg:pt-20 lg:pb-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-semibold">
                <Zap className="w-4 h-4" />
                Fast & Reliable Moving Service
              </div>
              
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
                Move Anything,<br />
                <span className="text-primary">Anywhere.</span>
              </h1>
              
              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                From small packages to full home relocations. Get matched with a driver in seconds and save 15-30% on every move.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button 
                  size="lg" 
                  className="h-14 px-8 text-lg rounded-xl shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 transition-all duration-300"
                  onClick={() => {
                    if (user && profile) {
                      setLocation("/book");
                    } else {
                      window.location.href = "/api/login";
                    }
                  }}
                  disabled={isLoading}
                  data-testid="button-ship-now"
                >
                  Ship Now
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="h-14 px-8 text-lg rounded-xl"
                  onClick={() => {
                    if (user && profile) {
                      setLocation("/driver");
                    } else {
                      window.location.href = "/api/login";
                    }
                  }}
                  data-testid="button-become-driver"
                >
                  <Truck className="mr-2 w-5 h-5" />
                  Become a Driver
                </Button>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-6 pt-6 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  24/7 Service
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  Verified Drivers
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-primary" />
                  Best Prices
                </div>
              </div>
            </div>

            {/* Hero Image/Stats */}
            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-full blur-3xl -z-10 opacity-60" />
              
              <Card className="p-8 bg-white/80 backdrop-blur-sm">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">10s</div>
                    <div className="text-sm text-muted-foreground">Avg. Matching Time</div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">30%</div>
                    <div className="text-sm text-muted-foreground">Save vs Market</div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">24/7</div>
                    <div className="text-sm text-muted-foreground">Always Available</div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">5K+</div>
                    <div className="text-sm text-muted-foreground">Active Drivers</div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>

      {/* Vehicle Types Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-display font-bold mb-3">Wide Vehicle Range</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              From motorcycles to heavy trucks - we have the right vehicle for every cargo type
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
            {vehicleTypes?.map((vt) => {
              const Icon = vehicleIcons[vt.type] || Truck;
              return (
                <div 
                  key={vt.id}
                  onClick={() => {
                    if (user && profile) {
                      setLocation(`/book?vehicle=${vt.id}`);
                    } else {
                      window.location.href = "/api/login";
                    }
                  }}
                  className="bg-background p-4 rounded-2xl border border-border/50 text-center hover:shadow-lg hover:border-primary/30 transition-all cursor-pointer group"
                  data-testid={`vehicle-card-${vt.type}`}
                >
                  <div className="w-12 h-12 mx-auto mb-3 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="font-semibold text-sm">{vt.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{vt.maxWeight}kg</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold mb-3">Why Choose MAAV?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              The smartest way to move your cargo
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Zap, title: "Fast Matching", desc: "Get matched with a driver in just 10 seconds" },
              { icon: DollarSign, title: "Best Prices", desc: "Save 15-30% compared to traditional moving" },
              { icon: ShieldCheck, title: "Verified Drivers", desc: "All drivers are background-checked" },
              { icon: MapPin, title: "Real-time Tracking", desc: "Track your cargo from pickup to delivery" },
            ].map((feature, i) => (
              <Card key={i} className="p-6 text-center hover:shadow-lg transition-shadow">
                <div className="w-14 h-14 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
                  <feature.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-display font-bold text-white mb-4">
            Ready to move?
          </h2>
          <p className="text-primary-foreground/80 mb-8 text-lg">
            Join thousands of satisfied customers and drivers
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              variant="secondary"
              className="h-14 px-8 text-lg rounded-xl"
              onClick={() => {
                if (user && profile) {
                  setLocation("/book");
                } else {
                  window.location.href = "/api/login";
                }
              }}
              data-testid="button-start-shipping"
            >
              Start Shipping
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="h-14 px-8 text-lg rounded-xl bg-transparent border-white text-white hover:bg-white/10"
              onClick={() => {
                if (user && profile) {
                  setLocation("/driver");
                } else {
                  window.location.href = "/api/login";
                }
              }}
              data-testid="button-drive-earn"
            >
              Drive & Earn
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            <span className="font-display font-bold">MAAV</span>
          </div>
          <p className="text-sm text-muted-foreground">
            2025 MAAV. Fast, reliable cargo delivery.
          </p>
        </div>
      </footer>
    </div>
  );
}
