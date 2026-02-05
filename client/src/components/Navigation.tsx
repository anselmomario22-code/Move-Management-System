import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Truck, LogOut, PlusCircle, User, Box, ArrowLeftRight, UserPlus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";

export function Navigation() {
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const switchRole = useMutation({
    mutationFn: async (activeRole: 'customer' | 'driver') => {
      return apiRequest(api.profiles.switchRole.method, api.profiles.switchRole.path, { activeRole });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: `Switched to ${data.activeRole} mode`,
        description: data.activeRole === 'driver' ? "You can now accept jobs" : "You can now book moves",
      });
      setLocation(data.activeRole === 'driver' ? '/driver' : '/dashboard');
    },
    onError: (error: Error) => {
      toast({
        title: "Cannot switch role",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  if (!user || !profile) return null;

  // Determine effective role (activeRole or original role)
  const effectiveRole = profile.activeRole || profile.role;
  const isActingAsDriver = effectiveRole === "driver";
  const isActingAsCustomer = effectiveRole === "customer";
  
  // Can switch to driver if original driver OR approved dual-role
  const canSwitchToDriver = profile.role === 'driver' || 
    (profile.canBeDriver && profile.verificationStatus === 'approved');
  
  // Can switch between roles
  const canSwitchRoles = profile.role !== 'admin' && (profile.role === 'driver' || canSwitchToDriver);
  
  // Show "Become a Driver" for customers who aren't approved yet
  const showBecomeDriver = profile.role === 'customer' && !profile.canBeDriver;

  return (
    <nav className="border-b border-border bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-8">
            <Link 
              href="/" 
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
              data-testid="link-home-logo"
            >
              <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
                <Box className="w-6 h-6" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight text-foreground">
                MAAV
              </span>
            </Link>

            <div className="hidden md:flex items-center space-x-1">
              {isActingAsCustomer && (
                <>
                  <NavLink href="/dashboard" active={location === "/dashboard"} icon={LayoutDashboard}>
                    Dashboard
                  </NavLink>
                  <NavLink href="/book" active={location === "/book"} icon={PlusCircle}>
                    Book Move
                  </NavLink>
                  {showBecomeDriver && (
                    <NavLink href="/become-driver" active={location === "/become-driver"} icon={UserPlus}>
                      Become a Driver
                    </NavLink>
                  )}
                </>
              )}
              
              {isActingAsDriver && (
                <>
                  <NavLink href="/driver" active={location === "/driver" || location === "/driver-dashboard"} icon={LayoutDashboard}>
                    My Jobs
                  </NavLink>
                  <NavLink href="/available-jobs" active={location === "/available-jobs"} icon={Truck}>
                    Find Jobs
                  </NavLink>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {canSwitchRoles && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const newRole = isActingAsDriver ? 'customer' : 'driver';
                  switchRole.mutate(newRole);
                }}
                disabled={switchRole.isPending}
                className="hidden sm:flex items-center gap-1.5 text-xs"
                data-testid="button-switch-role"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Switch to {isActingAsDriver ? 'Customer' : 'Driver'}
              </Button>
            )}

            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium text-foreground">
                {user.firstName} {user.lastName}
              </span>
              <span className="text-xs text-muted-foreground capitalize">
                {effectiveRole} {canSwitchRoles && effectiveRole !== profile.role && `(${profile.role})`}
              </span>
            </div>
            
            <Avatar className="h-9 w-9 border-2 border-white shadow-sm">
              <AvatarImage src={user.profileImageUrl || undefined} />
              <AvatarFallback>{user.firstName?.[0]}{user.lastName?.[0]}</AvatarFallback>
            </Avatar>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => logout()}
              className="text-muted-foreground hover:text-destructive transition-colors"
              data-testid="button-logout"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, children, active, icon: Icon }: { href: string; children: React.ReactNode; active: boolean; icon: any }) {
  return (
    <Link 
      href={href} 
      className={`
        flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
        ${active 
          ? "bg-primary/10 text-primary" 
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        }
      `}
    >
      <Icon className="w-4 h-4" />
      {children}
    </Link>
  );
}
