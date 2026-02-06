import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Truck, LogOut, PlusCircle, Box, ArrowLeftRight, UserPlus, FileText, Wallet, Briefcase, Shield, DollarSign, Globe, Package, Languages } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { useTranslation, localeNames } from "@/lib/i18n";

export function Navigation() {
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { locale, setLocale, availableLocales } = useTranslation();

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

  const effectiveRole = profile.activeRole || profile.role;
  const isAdmin = profile.role === 'admin';
  const isActingAsDriver = effectiveRole === "driver";
  const isActingAsCustomer = effectiveRole === "customer" && !isAdmin;
  
  const canSwitchToDriver = profile.role === 'driver' || 
    (profile.canBeDriver && profile.verificationStatus === 'approved');
  
  const canSwitchRoles = !isAdmin && (profile.role === 'driver' || canSwitchToDriver);
  
  const showBecomeDriver = profile.role === 'customer' && !profile.canBeDriver && !isAdmin;

  return (
    <>
      <nav className="border-b border-border bg-white/80 dark:bg-background/80 backdrop-blur-md sticky top-0 z-50">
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
                {isAdmin && (
                  <>
                    <NavLink href="/admin" active={location === "/admin"} icon={Shield}>
                      Dashboard
                    </NavLink>
                    <NavLink href="/admin/shipments" active={location === "/admin/shipments"} icon={Package}>
                      Shipments
                    </NavLink>
                    <NavLink href="/admin/pricing" active={location === "/admin/pricing"} icon={DollarSign}>
                      Pricing
                    </NavLink>
                    <NavLink href="/admin/countries" active={location === "/admin/countries"} icon={Globe}>
                      Countries
                    </NavLink>
                  </>
                )}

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
                    <NavLink href="/driver" active={location === "/driver" || location === "/driver-dashboard"} icon={Briefcase}>
                      My Jobs
                    </NavLink>
                    <NavLink href="/available-jobs" active={location === "/available-jobs"} icon={Truck}>
                      Find Jobs
                    </NavLink>
                    <NavLink href="/driver/earnings" active={location === "/driver/earnings"} icon={Wallet}>
                      Earnings
                    </NavLink>
                    <NavLink href="/driver/documents" active={location === "/driver/documents"} icon={FileText}>
                      Documents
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
                  className="flex items-center gap-1.5 text-xs"
                  data-testid="button-switch-role"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Switch to {isActingAsDriver ? 'Customer' : 'Driver'}</span>
                  <span className="sm:hidden">{isActingAsDriver ? 'Customer' : 'Driver'}</span>
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid="button-language-selector"
                    title="Change language"
                  >
                    <Languages className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {availableLocales.map((loc) => (
                    <DropdownMenuItem
                      key={loc}
                      onClick={() => setLocale(loc)}
                      className={locale === loc ? "bg-primary/10 text-primary" : ""}
                      data-testid={`button-locale-${loc}`}
                    >
                      {localeNames[loc]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-medium text-foreground">
                  {user.firstName} {user.lastName}
                </span>
                <span className="text-xs text-muted-foreground capitalize">
                  {isAdmin ? 'Admin' : effectiveRole}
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

      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-white/95 dark:bg-background/95 backdrop-blur-md safe-area-bottom">
        <div className="flex items-center justify-around h-14">
          {isAdmin && (
            <>
              <MobileNavLink href="/admin" active={location === "/admin"} icon={Shield} label="Admin" />
              <MobileNavLink href="/admin/shipments" active={location === "/admin/shipments"} icon={Package} label="Shipments" />
              <MobileNavLink href="/admin/pricing" active={location === "/admin/pricing"} icon={DollarSign} label="Pricing" />
              <MobileNavLink href="/admin/countries" active={location === "/admin/countries"} icon={Globe} label="Countries" />
            </>
          )}
          {isActingAsCustomer && (
            <>
              <MobileNavLink href="/dashboard" active={location === "/dashboard"} icon={LayoutDashboard} label="Dashboard" />
              <MobileNavLink href="/book" active={location === "/book"} icon={PlusCircle} label="Book" />
              {showBecomeDriver && (
                <MobileNavLink href="/become-driver" active={location === "/become-driver"} icon={UserPlus} label="Drive" />
              )}
            </>
          )}
          {isActingAsDriver && (
            <>
              <MobileNavLink href="/driver" active={location === "/driver" || location === "/driver-dashboard"} icon={Briefcase} label="Jobs" />
              <MobileNavLink href="/available-jobs" active={location === "/available-jobs"} icon={Truck} label="Find" />
              <MobileNavLink href="/driver/earnings" active={location === "/driver/earnings"} icon={Wallet} label="Earnings" />
              <MobileNavLink href="/driver/documents" active={location === "/driver/documents"} icon={FileText} label="Docs" />
            </>
          )}
        </div>
      </div>
    </>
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

function MobileNavLink({ href, active, icon: Icon, label }: { href: string; active: boolean; icon: any; label: string }) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
      data-testid={`mobile-nav-${label.toLowerCase()}`}
    >
      <Icon className={`w-5 h-5 ${active ? "text-primary" : ""}`} />
      <span>{label}</span>
    </Link>
  );
}
