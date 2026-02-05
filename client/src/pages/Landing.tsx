import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Box, Truck, ShieldCheck, MapPin, ArrowRight } from "lucide-react";

export default function Landing() {
  const { isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-background font-body selection:bg-primary/20">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background" />
        
        <header className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-2 rounded-xl shadow-lg shadow-primary/20">
              <Box className="w-6 h-6" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight">Qmove</span>
          </div>
          <Button 
            variant="ghost" 
            className="font-medium hover:bg-white/50"
            onClick={() => window.location.href = "/api/login"}
          >
            Login
          </Button>
        </header>

        <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 lg:pt-32 lg:pb-40">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground leading-[1.1]">
                Moving made <br/>
                <span className="text-primary bg-primary/10 px-4 rounded-2xl inline-block -rotate-1 mt-2">simple.</span>
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
                Connect with professional drivers instantly. Track your move in real-time. Experience the future of relocation.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button 
                  size="lg" 
                  className="h-14 px-8 text-lg rounded-2xl shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-300"
                  onClick={() => window.location.href = "/api/login"}
                  disabled={isLoading}
                >
                  Get Started
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="h-14 px-8 text-lg rounded-2xl bg-white/50 backdrop-blur-sm hover:bg-white transition-all duration-300"
                >
                  Learn More
                </Button>
              </div>

              <div className="flex items-center gap-6 pt-8 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  Insured Moves
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5 text-primary" />
                  Verified Drivers
                </div>
              </div>
            </div>

            <div className="relative lg:h-[600px] w-full">
              {/* Abstract decoration */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-tr from-primary/20 to-accent/20 rounded-full blur-3xl -z-10 opacity-60 animate-pulse" />
              
              {/* Unsplash Image with descriptive comment */}
              {/* modern moving truck logistics delivery happy family unpacking */}
              <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white rotate-2 hover:rotate-0 transition-transform duration-700">
                <img 
                  src="https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=1600"
                  alt="Happy family moving in"
                  className="w-full h-full object-cover"
                />
                
                {/* Floating card */}
                <div className="absolute bottom-8 left-8 right-8 bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-lg border border-white/50">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                      <Truck className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground">Move In Progress</h3>
                      <p className="text-sm text-muted-foreground">Arriving in 15 mins</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
