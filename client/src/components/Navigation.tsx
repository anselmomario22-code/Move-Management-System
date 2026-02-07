import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, Truck, LogOut, PlusCircle, ArrowLeftRight, UserPlus, FileText, Wallet, Briefcase, Shield, DollarSign, Globe, Package, ChevronDown, Mail, User, Settings } from "lucide-react";
import maavLogo from "@assets/05-maav-logo-site-01_1770369362820.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
  const { t, locale, setLocale, availableLocales } = useTranslation();

  const switchRole = useMutation({
    mutationFn: async (activeRole: 'customer' | 'driver') => {
      return apiRequest(api.profiles.switchRole.method, api.profiles.switchRole.path, { activeRole });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: [api.profiles.me.path] });
      toast({
        title: `${t("nav.switchTo")} ${data.activeRole === 'driver' ? t("nav.driver") : t("nav.customer")}`,
        description: data.activeRole === 'driver' ? t("driver.switchedToDriver") : t("driver.switchedToCustomer"),
      });
      setLocation(data.activeRole === 'driver' ? '/driver' : '/dashboard');
    },
    onError: (error: Error) => {
      toast({
        title: t("driver.cannotSwitch"),
        description: error.message || "",
        variant: "destructive",
      });
    },
  });

  if (!user || !profile) return null;

  const effectiveRole = profile.activeRole || profile.role;
  const isAdmin = profile.role === 'admin';
  const isActingAsDriver = !isAdmin && effectiveRole === "driver";
  const isActingAsCustomer = !isAdmin && effectiveRole !== "driver";
  
  const canSwitchToDriver = profile.role === 'driver' || 
    (profile.canBeDriver && profile.verificationStatus === 'approved');
  
  const canSwitchRoles = !isAdmin && (profile.role === 'driver' || canSwitchToDriver);
  
  const showBecomeDriver = !isAdmin && !profile.canBeDriver && profile.role !== 'driver';

  return (
    <>
      <nav className={`border-b sticky top-0 z-50 backdrop-blur-md ${isAdmin ? 'border-primary bg-white/95 dark:bg-background/95 border-t-[3px] border-t-primary' : 'border-border bg-white/80 dark:bg-background/80'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <Link 
                href={isAdmin ? "/admin" : "/"} 
                className="flex items-center cursor-pointer hover:opacity-80 transition-opacity gap-2 flex-shrink-0"
                data-testid="link-home-logo"
              >
                <img 
                  src={maavLogo} 
                  alt="MAAV Logistics" 
                  className="h-9 w-auto object-contain"
                  data-testid="img-maav-logo"
                />
                {isAdmin && (
                  <Badge variant="outline" className="border-primary/50 text-primary bg-primary/10 text-xs font-bold">
                    ADMIN
                  </Badge>
                )}
              </Link>

              <div className="hidden lg:flex items-center gap-1 min-w-0 flex-wrap">
                {isAdmin && (
                  <>
                    <AdminNavLink href="/admin" active={location === "/admin"} icon={Shield}>
                      {t("nav.dashboard")}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/shipments" active={location === "/admin/shipments"} icon={Package}>
                      {t("nav.shipments")}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/users" active={location === "/admin/users"} icon={User}>
                      {t("admin.users") || "Users"}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/pricing" active={location === "/admin/pricing"} icon={DollarSign}>
                      {t("nav.pricing")}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/countries" active={location === "/admin/countries"} icon={Globe}>
                      {t("nav.countries")}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/drivers" active={location === "/admin/drivers"} icon={Truck}>
                      {t("adminDrivers.title")}
                    </AdminNavLink>
                    <AdminNavLink href="/admin/invitations" active={location === "/admin/invitations"} icon={Mail}>
                      {t("admin.invitations") || "Invitations"}
                    </AdminNavLink>
                  </>
                )}

                {isActingAsCustomer && (
                  <>
                    <NavLink href="/dashboard" active={location === "/dashboard"} icon={LayoutDashboard}>
                      {t("nav.dashboard")}
                    </NavLink>
                    <NavLink href="/book" active={location === "/book"} icon={PlusCircle}>
                      {t("nav.bookMove")}
                    </NavLink>
                    {showBecomeDriver && (
                      <NavLink href="/become-driver" active={location === "/become-driver"} icon={UserPlus}>
                        {t("nav.becomeDriver")}
                      </NavLink>
                    )}
                  </>
                )}
                
                {isActingAsDriver && (
                  <>
                    <NavLink href="/driver" active={location === "/driver" || location === "/driver-dashboard"} icon={Briefcase}>
                      {t("nav.myJobs")}
                    </NavLink>
                    <NavLink href="/available-jobs" active={location === "/available-jobs"} icon={Truck}>
                      {t("nav.findJobs")}
                    </NavLink>
                    <NavLink href="/driver/earnings" active={location === "/driver/earnings"} icon={Wallet}>
                      {t("nav.earnings")}
                    </NavLink>
                    <NavLink href="/driver/documents" active={location === "/driver/documents"} icon={FileText}>
                      {t("nav.documents")}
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
                  <span className="hidden sm:inline">{t("nav.switchTo")} {isActingAsDriver ? t("nav.customer") : t("nav.driver")}</span>
                  <span className="sm:hidden">{isActingAsDriver ? t("nav.customer") : t("nav.driver")}</span>
                </Button>
              )}


              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="button-language-selector"
                    className="gap-1.5 font-medium"
                  >
                    <Globe className="w-4 h-4" />
                    <span className="hidden sm:inline">{localeNames[locale]}</span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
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
                <span className="text-sm font-medium text-foreground" data-testid="text-nav-username">
                  {user.firstName} {user.lastName}
                </span>
                <span className="text-xs capitalize text-muted-foreground" data-testid="text-nav-role">
                  {isAdmin ? t("nav.admin") : isActingAsDriver ? t("nav.driver") : t("nav.customer")}
                </span>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 cursor-pointer" data-testid="button-avatar-menu">
                    <Avatar className="h-9 w-9 border-2 border-white shadow-sm">
                      <AvatarImage src={user.profileImageUrl || undefined} />
                      <AvatarFallback>{user.firstName?.[0]}{user.lastName?.[0]}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setLocation("/profile")}
                    data-testid="menu-item-profile"
                  >
                    <User className="w-4 h-4 mr-2" />
                    {t("nav.myProfile")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setLocation("/profile")}
                    data-testid="menu-item-settings"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    {t("nav.settings")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="text-destructive focus:text-destructive"
                    data-testid="menu-item-logout"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    {t("nav.logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </nav>

      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-white/95 dark:bg-background/95 backdrop-blur-md safe-area-bottom">
        <div className="flex items-center justify-around h-14">
          {isAdmin && (
            <>
              <MobileNavLink href="/admin" active={location === "/admin"} icon={Shield} label={t("nav.admin")} />
              <MobileNavLink href="/admin/shipments" active={location === "/admin/shipments"} icon={Package} label={t("nav.shipments")} />
              <MobileNavLink href="/admin/users" active={location === "/admin/users"} icon={User} label={t("admin.users")} />
              <MobileNavLink href="/admin/drivers" active={location === "/admin/drivers"} icon={Truck} label={t("adminDrivers.title")} />
            </>
          )}
          {isActingAsCustomer && (
            <>
              <MobileNavLink href="/dashboard" active={location === "/dashboard"} icon={LayoutDashboard} label={t("nav.dashboard")} />
              <MobileNavLink href="/book" active={location === "/book"} icon={PlusCircle} label={t("nav.bookMove")} />
              {showBecomeDriver && (
                <MobileNavLink href="/become-driver" active={location === "/become-driver"} icon={UserPlus} label={t("nav.becomeDriver")} />
              )}
            </>
          )}
          {isActingAsDriver && (
            <>
              <MobileNavLink href="/driver" active={location === "/driver" || location === "/driver-dashboard"} icon={Briefcase} label={t("nav.myJobs")} />
              <MobileNavLink href="/available-jobs" active={location === "/available-jobs"} icon={Truck} label={t("nav.findJobs")} />
              <MobileNavLink href="/driver/earnings" active={location === "/driver/earnings"} icon={Wallet} label={t("nav.earnings")} />
              <MobileNavLink href="/driver/documents" active={location === "/driver/documents"} icon={FileText} label={t("nav.documents")} />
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

function AdminNavLink({ href, children, active, icon: Icon }: { href: string; children: React.ReactNode; active: boolean; icon: any }) {
  return (
    <Link 
      href={href} 
      className={`
        flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 whitespace-nowrap
        ${active 
          ? "bg-primary/20 text-primary" 
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }
      `}
    >
      <Icon className="w-3.5 h-3.5" />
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
