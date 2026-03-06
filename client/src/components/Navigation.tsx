import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, Truck, LogOut, PlusCircle, UserPlus, FileText, Wallet, Briefcase, Shield, DollarSign, Globe, Package, ChevronDown, Mail, User, Settings, BarChart3, Banknote, Menu } from "lucide-react";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { useTranslation, localeNames } from "@/lib/i18n";

export function Navigation() {
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();
  const [location, setLocation] = useLocation();
  const { t, locale, setLocale, availableLocales } = useTranslation();

  if (!user || !profile) return null;

  const effectiveRole = profile.activeRole || profile.role;
  const isAdmin = profile.role === 'admin';
  const isActingAsDriver = !isAdmin && effectiveRole === "driver";
  const isActingAsCustomer = !isAdmin && effectiveRole !== "driver";
  
  const showBecomeDriver = !isAdmin && !profile.canBeDriver && profile.role !== 'driver';

  const adminLinks = [
    { href: "/admin", icon: Shield, label: t("nav.dashboard") },
    { href: "/admin/shipments", icon: Package, label: t("nav.shipments") },
    { href: "/admin/users", icon: User, label: t("admin.users") || "Users" },
    { href: "/admin/pricing", icon: DollarSign, label: t("nav.pricing") },
    { href: "/admin/countries", icon: Globe, label: t("nav.countries") },
    { href: "/admin/drivers", icon: Truck, label: t("adminDrivers.title") },
    { href: "/admin/invitations", icon: Mail, label: t("admin.invitations") || "Invitations" },
  ];

  const ultraAdminLinks = profile?.adminLevel === 'ultra' ? [
    { href: "/admin/finance", icon: Banknote, label: t("ultra.financeTitle") },
    { href: "/admin/reports", icon: BarChart3, label: t("reports.title") },
  ] : [];

  const allAdminLinks = [...adminLinks, ...ultraAdminLinks];

  return (
    <>
      <nav className={`border-b sticky top-0 z-50 backdrop-blur-md ${isAdmin ? 'bg-white/95 dark:bg-background/95 shadow-sm' : 'border-border bg-white/80 dark:bg-background/80'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Link 
                href={isAdmin ? "/admin" : "/"} 
                className="flex items-center cursor-pointer hover:opacity-80 transition-opacity gap-2 flex-shrink-0"
                data-testid="link-home-logo"
              >
                <img 
                  src={maavLogo} 
                  alt="MAAV Logistics" 
                  className="h-12 w-auto object-contain"
                  data-testid="img-maav-logo"
                />
              </Link>

              {isAdmin && (
                <>
                  <div className="h-5 w-px bg-border hidden sm:block" />
                  <div className="hidden lg:flex items-center gap-0.5">
                    {adminLinks.map((link) => {
                      const active = location === link.href;
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? "bg-primary/10 text-primary border-b-2 border-primary"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted"
                          }`}
                          data-testid={`nav-admin-${link.href.split("/").pop()}`}
                        >
                          <link.icon className="w-3.5 h-3.5" />
                          {link.label}
                        </Link>
                      );
                    })}
                    {ultraAdminLinks.length > 0 && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                              ultraAdminLinks.some((l) => location === l.href)
                                ? "bg-primary/10 text-primary border-b-2 border-primary"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            }`}
                            data-testid="nav-admin-more"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            {t("nav.more") || "More"}
                            <ChevronDown className="w-3 h-3 opacity-60" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {ultraAdminLinks.map((link) => (
                            <DropdownMenuItem
                              key={link.href}
                              onClick={() => setLocation(link.href)}
                              className={location === link.href ? "bg-primary/10 text-primary" : ""}
                              data-testid={`nav-admin-${link.href.split("/").pop()}`}
                            >
                              <link.icon className="w-4 h-4 mr-2" />
                              {link.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <div className="lg:hidden">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-1.5 h-8" data-testid="button-admin-menu">
                          <Menu className="w-4 h-4" />
                          <span className="text-xs">Menu</span>
                          <ChevronDown className="w-3 h-3 opacity-60" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-52">
                        <DropdownMenuLabel className="text-xs text-muted-foreground">Admin</DropdownMenuLabel>
                        {allAdminLinks.map((link) => (
                          <DropdownMenuItem
                            key={link.href}
                            onClick={() => setLocation(link.href)}
                            className={location === link.href ? "bg-primary/10 text-primary border-l-2 border-accent" : ""}
                            data-testid={`menu-admin-${link.href.split("/").pop()}`}
                          >
                            <link.icon className="w-4 h-4 mr-2" />
                            {link.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </>
              )}

              {isActingAsCustomer && (
                <div className="hidden sm:flex items-center gap-1">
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
                </div>
              )}
              
              {isActingAsDriver && (
                <div className="hidden sm:flex items-center gap-1">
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
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid="button-language-selector"
                    className="gap-1 h-8 px-2"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-xs">{localeNames[locale]}</span>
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

              <div className="h-5 w-px bg-border hidden sm:block" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 cursor-pointer pr-1" data-testid="button-avatar-menu">
                    <Avatar className="h-8 w-8 border border-border">
                      <AvatarImage src={user.profileImageUrl || undefined} />
                      <AvatarFallback className="text-xs">{user.firstName?.[0]}{user.lastName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:flex flex-col items-start">
                      <span className="text-xs font-medium text-foreground leading-tight" data-testid="text-nav-username">
                        {user.firstName}
                      </span>
                      <span className="text-[10px] capitalize text-muted-foreground leading-tight" data-testid="text-nav-role">
                        {isAdmin ? t("nav.admin") : isActingAsDriver ? t("nav.driver") : t("nav.customer")}
                      </span>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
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
              {profile?.adminLevel === 'ultra' && (
                <>
                  <MobileNavLink href="/admin/finance" active={location === "/admin/finance"} icon={Banknote} label={t("ultra.financeTitle")} />
                  <MobileNavLink href="/admin/reports" active={location === "/admin/reports"} icon={BarChart3} label={t("reports.title")} />
                </>
              )}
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
        flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors
        ${active 
          ? "bg-primary/10 text-primary border-b-2 border-accent" 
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
        active ? "text-primary border-t-2 border-accent" : "text-muted-foreground"
      }`}
      data-testid={`mobile-nav-${label.toLowerCase()}`}
    >
      <Icon className={`w-5 h-5 ${active ? "text-primary" : ""}`} />
      <span>{label}</span>
    </Link>
  );
}
