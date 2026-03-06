import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Truck,
  ShieldCheck,
  Clock,
  DollarSign,
  ArrowRight,
  Bike,
  Car,
  Package,
  Zap,
  MapPin,
  Loader2,
  Globe,
  ChevronDown,
  BoxIcon,
  Home,
  ClipboardList,
  CheckCircle2,
  Send,
  Shield,
  User,
  FileText,
  Camera,
  X,
} from "lucide-react";
import { useLocation, Link } from "wouter";
import maavLogo from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";
import {
  useTranslation,
  localeNames,
} from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getUserCountryCode, getUserCurrencyCode } from "@/lib/currency";
import { getRegionalConfig, applyPhoneMask, getPhoneWithCode } from "@/lib/regional";
import { PhoneCountrySelector, getFullPhoneNumber } from "@/components/PhoneCountrySelector";
import { LocationInput } from "@/components/LocationInput";


export default function Landing() {
  const { user, isLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [, setLocation] = useLocation();
  const { t, locale, setLocale, availableLocales } = useTranslation();
  const { toast } = useToast();
  const countryCode = getUserCountryCode();
  const regional = useMemo(() => getRegionalConfig(countryCode), [countryCode]);
  const currencyCode = getUserCurrencyCode();
  const currencySymbol = useMemo(() => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode }).formatToParts(0).find(p => p.type === "currency")?.value || currencyCode;
    } catch { return currencyCode; }
  }, [currencyCode]);

  const HERO_ROTATING_COUNT = 6;
  const HERO_ROTATE_INTERVAL = 10000;
  const [heroMessageIndex, setHeroMessageIndex] = useState(-1);
  const [heroFading, setHeroFading] = useState(false);

  useEffect(() => {
    let fadeTimeout: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setHeroFading(true);
      fadeTimeout = setTimeout(() => {
        setHeroMessageIndex((prev) => {
          const next = prev + 1;
          return next >= HERO_ROTATING_COUNT ? -1 : next;
        });
        setHeroFading(false);
      }, 400);
    }, HERO_ROTATE_INTERVAL);
    return () => {
      clearInterval(interval);
      clearTimeout(fadeTimeout);
    };
  }, []);

  const heroSubtitle = useMemo(() => {
    if (heroMessageIndex === -1) {
      const countryKey = `landing.heroSubtitle.${countryCode}` as any;
      const countryText = t(countryKey);
      return countryText !== countryKey ? countryText : t("landing.heroSubtitle.DEFAULT" as any);
    }
    const rotatingKey = `landing.heroRotating.${heroMessageIndex}` as any;
    const rotatingText = t(rotatingKey);
    if (rotatingText !== rotatingKey) return rotatingText;
    const countryKey = `landing.heroSubtitle.${countryCode}` as any;
    const countryText = t(countryKey);
    return countryText !== countryKey ? countryText : t("landing.heroSubtitle.DEFAULT" as any);
  }, [countryCode, heroMessageIndex, t]);

  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [quoteSending, setQuoteSending] = useState(false);
  const [quoteSuccess, setQuoteSuccess] = useState(false);
  const [quotePhoneCountry, setQuotePhoneCountry] = useState(countryCode || "BR");
  const [quoteWhatsappCountry, setQuoteWhatsappCountry] = useState(countryCode || "BR");
  const [quoteWhatsappSameAsPhone, setQuoteWhatsappSameAsPhone] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    name: "",
    email: "",
    phone: "",
    whatsapp: "",
    clientType: "",
    hasInvoice: "",
    cargoWeight: "",
    cargoLength: "",
    cargoWidth: "",
    cargoHeight: "",
    invoiceValue: "",
    cargoDescription: "",
    cargoPhotoUrl: "",
    pickupLocation: "",
    pickupNumber: "",
    pickupComplement: "",
    pickupNeighborhood: "",
    pickupCity: "",
    pickupState: "",
    pickupPostalCode: "",
    deliveryLocation: "",
    deliveryNumber: "",
    deliveryComplement: "",
    deliveryNeighborhood: "",
    deliveryCity: "",
    deliveryState: "",
    deliveryPostalCode: "",
  });
  const [cargoPhotoUploading, setCargoPhotoUploading] = useState(false);
  const cargoPhotoInputRef = useRef<HTMLInputElement>(null);

  const applyPostalCodeMask = (value: string): string => {
    if (regional.countryCode === "BR") {
      const digits = value.replace(/\D/g, '').slice(0, 8);
      if (digits.length <= 5) return digits;
      return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
    }
    if (regional.countryCode === "US") {
      return value.replace(/\D/g, '').slice(0, 5);
    }
    return value.slice(0, 10);
  };
  const quoteFormRef = useRef<HTMLDivElement>(null);

  const handleShipNow = (serviceType?: string) => {
    if (serviceType) {
      setLocation(`/book?service=${serviceType}`);
    } else {
      setLocation("/book");
    }
  };

  const handleBecomeDriver = () => {
    setLocation("/register-driver");
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteForm.name || !quoteForm.email || !quoteForm.phone || !quoteForm.clientType || !quoteForm.hasInvoice || !quoteForm.pickupLocation || !quoteForm.pickupCity || !quoteForm.deliveryLocation || !quoteForm.deliveryCity) {
      toast({ title: t("landing.quoteError"), variant: "destructive" });
      return;
    }
    setQuoteSending(true);
    const whatsappVal = quoteWhatsappSameAsPhone
      ? getFullPhoneNumber(quoteForm.phone, quotePhoneCountry)
      : (quoteForm.whatsapp ? getFullPhoneNumber(quoteForm.whatsapp, quoteWhatsappCountry) : getFullPhoneNumber(quoteForm.phone, quotePhoneCountry));
    try {
      await apiRequest("POST", "/api/quote-request", {
        ...quoteForm,
        phone: getFullPhoneNumber(quoteForm.phone, quotePhoneCountry),
        whatsapp: whatsappVal,
        locale: locale,
        currencyCode: currencyCode,
      });
      setQuoteSuccess(true);
      toast({ title: t("landing.quoteSuccess") });
    } catch {
      toast({ title: t("landing.quoteError"), variant: "destructive" });
    } finally {
      setQuoteSending(false);
    }
  };

  const handleCargoPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large (max 10MB)", variant: "destructive" });
      return;
    }
    setCargoPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload-public", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const { url } = await res.json();
      setQuoteForm(prev => ({ ...prev, cargoPhotoUrl: url }));
    } catch {
      toast({ title: "Failed to upload photo", variant: "destructive" });
    } finally {
      setCargoPhotoUploading(false);
      if (cargoPhotoInputRef.current) cargoPhotoInputRef.current.value = "";
    }
  };

  const handleShowQuoteForm = () => {
    setShowQuoteForm(true);
    setTimeout(() => {
      quoteFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  if (isLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Don't auto-redirect to onboarding from landing - let users see the page
  // and access admin setup. AuthWrapper handles onboarding for protected routes.

  return (
    <div className="min-h-screen bg-background font-body selection:bg-primary/20">
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-primary/5">
        <header className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <img
              src={maavLogo}
              alt="MAAV Logistics"
              className="h-16 sm:h-20 w-auto object-contain"
              data-testid="img-landing-logo"
            />
          </div>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="button-landing-language"
                  className="gap-1.5 font-medium"
                >
                  <Globe className="w-4 h-4" />
                  <span>{localeNames[locale]}</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {availableLocales.map((loc) => (
                  <DropdownMenuItem
                    key={loc}
                    onClick={() => setLocale(loc)}
                    className={
                      locale === loc
                        ? "bg-primary/10 text-primary font-semibold"
                        : ""
                    }
                    data-testid={`button-landing-locale-${loc}`}
                  >
                    {localeNames[loc]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {user && profile ? (
              <>
                {profile.role === "admin" && (
                  <Link href="/admin">
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid="button-admin-panel"
                      className="gap-1.5 font-medium"
                    >
                      <Shield className="w-4 h-4" />
                      Admin
                    </Button>
                  </Link>
                )}
                <Button
                  className="shadow-lg shadow-primary/25"
                  onClick={() =>
                    setLocation(
                      profile.role === "driver"
                        ? "/driver"
                        : profile.role === "admin"
                          ? "/admin"
                          : "/dashboard",
                    )
                  }
                  data-testid="button-go-dashboard"
                >
                  {t("landing.goToDashboard")}
                </Button>
              </>
            ) : user && !profile ? (
              <div className="flex items-center gap-2">
                <Button
                  className="shadow-lg shadow-primary/25"
                  onClick={() => setLocation("/book")}
                  data-testid="button-complete-profile"
                >
                  {t("landing.shipNow")}
                </Button>
              </div>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="font-medium"
                  onClick={() => setLocation("/login")}
                  data-testid="button-login-client"
                >
                  <User className="mr-2 w-4 h-4" />
                  {t("nav.loginClient")}
                </Button>
                <Button
                  variant="outline"
                  className="font-medium"
                  onClick={() => setLocation("/login-driver")}
                  data-testid="button-login-driver"
                >
                  <Truck className="mr-2 w-4 h-4" />
                  {t("nav.loginDriver")}
                </Button>
                <Button
                  className="shadow-lg shadow-primary/25"
                  onClick={() => setLocation("/book")}
                  data-testid="button-get-started"
                >
                  {t("landing.getStarted")}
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
                {t("landing.tagline")}
              </div>

              <h1
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]"
                data-testid="text-hero-title"
              >
                {t("landing.hero")}
                <br />
                <span className="text-primary">
                  {t("landing.heroHighlight")}
                </span>
              </h1>

              <p
                className="text-lg text-muted-foreground leading-relaxed max-w-lg min-h-[4.5rem] transition-opacity duration-400"
                style={{ opacity: heroFading ? 0 : 1, transition: 'opacity 0.4s ease-in-out' }}
                data-testid="text-hero-subtitle"
              >
                {heroSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  size="lg"
                  className="text-base rounded-xl shadow-lg shadow-primary/25"
                  onClick={() => handleShipNow()}
                  disabled={isLoading}
                  data-testid="button-ship-now"
                >
                  {t("landing.shipNow")}
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-base rounded-xl"
                  onClick={handleBecomeDriver}
                  data-testid="button-become-driver"
                >
                  <Truck className="mr-2 w-5 h-5" />
                  {t("landing.becomeDriver")}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-6 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  {t("landing.24service")}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  {t("landing.verifiedDrivers")}
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-primary" />
                  {t("landing.bestPrices")}
                </div>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-primary/10 rounded-full blur-3xl -z-10 opacity-60" />

              <Card className="p-8 bg-white/80 dark:bg-card/80 backdrop-blur-sm">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">10s</div>
                    <div className="text-sm text-muted-foreground">
                      {t("landing.avgMatchTime")}
                    </div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">30%</div>
                    <div className="text-sm text-muted-foreground">
                      {t("landing.saveVsMarket")}
                    </div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">24/7</div>
                    <div className="text-sm text-muted-foreground">
                      {t("landing.alwaysAvailable")}
                    </div>
                  </div>
                  <div className="text-center p-4 bg-primary/5 rounded-2xl">
                    <div className="text-3xl font-bold text-primary">5K+</div>
                    <div className="text-sm text-muted-foreground">
                      {t("landing.activeDrivers")}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>

      <section className="py-16 bg-muted/30" data-testid="section-services">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2
              className="text-3xl font-display font-bold mb-3"
              data-testid="text-services-title"
            >
              {t("landing.servicesTitle")}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("landing.servicesDesc")}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {[
              {
                icon: Truck,
                title: t("landing.serviceCargo"),
                desc: t("landing.serviceCargoDesc"),
                testId: "card-service-cargo",
                serviceType: "cargo",
              },
              {
                icon: Package,
                title: t("landing.servicePackages"),
                desc: t("landing.servicePackagesDesc"),
                testId: "card-service-packages",
                serviceType: "packages",
              },
              {
                icon: Home,
                title: t("landing.serviceMovers"),
                desc: t("landing.serviceMoversDesc"),
                testId: "card-service-movers",
                serviceType: "moving",
              },
            ].map((service) => (
              <Card
                key={service.testId}
                className="p-6 cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleShipNow(service.serviceType)}
                data-testid={service.testId}
              >
                <div className="w-14 h-14 mb-4 rounded-2xl flex items-center justify-center bg-primary/10">
                  <service.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-bold text-lg mb-2">{service.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {service.desc}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/30" data-testid="section-how-it-works">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2
              className="text-3xl font-display font-bold mb-3"
              data-testid="text-how-it-works"
            >
              {t("landing.howItWorks")}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("landing.howItWorksDesc")}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "1",
                icon: ClipboardList,
                title: t("landing.step1Title"),
                desc: t("landing.step1Desc"),
              },
              {
                step: "2",
                icon: Send,
                title: t("landing.step2Title"),
                desc: t("landing.step2Desc"),
              },
              {
                step: "3",
                icon: CheckCircle2,
                title: t("landing.step3Title"),
                desc: t("landing.step3Desc"),
              },
            ].map((item) => (
              <div
                key={item.step}
                className="text-center"
                data-testid={`step-${item.step}`}
              >
                <div className="relative w-16 h-16 mx-auto mb-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                    <item.icon className="w-7 h-7 text-primary" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-7 h-7 bg-accent text-accent-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    {item.step}
                  </div>
                </div>
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold mb-3">
              {t("landing.whyChoose")}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("landing.whyChooseDesc")}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Zap,
                title: t("landing.fastMatching"),
                desc: t("landing.fastMatchingDesc"),
              },
              {
                icon: DollarSign,
                title: t("landing.bestPrices"),
                desc: t("landing.bestPricesDesc"),
              },
              {
                icon: ShieldCheck,
                title: t("landing.verifiedDrivers"),
                desc: t("landing.verifiedDriversDesc"),
              },
              {
                icon: MapPin,
                title: t("landing.realTimeTracking"),
                desc: t("landing.realTimeTrackingDesc"),
              },
            ].map((feature, i) => (
              <Card
                key={i}
                className="p-6 text-center hover:shadow-lg transition-shadow"
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center bg-primary/10">
                  <feature.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-primary border-t-4 border-primary" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2
            className="text-3xl font-display font-bold text-white mb-4"
            data-testid="text-cta-title"
          >
            {t("landing.readyToShip")}
          </h2>
          <p className="text-primary-foreground/80 mb-8 text-lg">
            {t("landing.joinThousands")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              variant="secondary"
              className="text-base rounded-xl"
              onClick={() => handleShipNow()}
              data-testid="button-start-shipping"
            >
              {t("landing.startShipping")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-base rounded-xl bg-white/10 backdrop-blur-sm border-white/40 text-white"
              onClick={handleBecomeDriver}
              data-testid="button-drive-earn"
            >
              {t("landing.driveAndEarn")}
            </Button>
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/30" data-testid="section-quote-request">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
              <FileText className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-3" data-testid="text-quote-title">
              {t("landing.quoteTitle")}
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto mb-4">
              {t("landing.quoteDesc")}
            </p>
            {!showQuoteForm && !quoteSuccess && (
              <div className="flex flex-col items-center gap-3">
                <Button
                  variant="default"
                  size="lg"
                  className="text-base rounded-xl"
                  onClick={() => setLocation("/book")}
                  data-testid="button-book-instead"
                >
                  <ArrowRight className="mr-2 w-5 h-5" />
                  {t("landing.quoteBookInstead")}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-base rounded-xl"
                  onClick={handleShowQuoteForm}
                  data-testid="button-request-quote"
                >
                  <FileText className="mr-2 w-5 h-5" />
                  {t("landing.quoteButton")}
                </Button>
              </div>
            )}
          </div>

          {quoteSuccess ? (
            <Card className="p-8 text-center" data-testid="quote-success-card">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <p className="text-lg font-semibold text-green-700 dark:text-green-400">
                {t("landing.quoteSuccess")}
              </p>
            </Card>
          ) : showQuoteForm ? (
            <Card className="p-6 sm:p-8" ref={quoteFormRef} data-testid="quote-form-card">
              <form onSubmit={handleQuoteSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quote-name">{t("landing.quoteName")}</Label>
                    <Input
                      id="quote-name"
                      value={quoteForm.name}
                      onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })}
                      required
                      data-testid="input-quote-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quote-email">{t("landing.quoteEmail")}</Label>
                    <Input
                      id="quote-email"
                      type="email"
                      value={quoteForm.email}
                      onChange={(e) => setQuoteForm({ ...quoteForm, email: e.target.value })}
                      required
                      data-testid="input-quote-email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quote-phone">{t("landing.quotePhone")}</Label>
                  <PhoneCountrySelector
                    selectedCountry={quotePhoneCountry}
                    onCountryChange={setQuotePhoneCountry}
                    phone={quoteForm.phone}
                    onPhoneChange={(val) => setQuoteForm({ ...quoteForm, phone: val })}
                    data-testid="input-quote-phone"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>{t("landing.quoteWhatsApp")}</Label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={quoteWhatsappSameAsPhone}
                        onChange={(e) => {
                          setQuoteWhatsappSameAsPhone(e.target.checked);
                          if (e.target.checked) {
                            setQuoteForm({ ...quoteForm, whatsapp: quoteForm.phone });
                            setQuoteWhatsappCountry(quotePhoneCountry);
                          }
                        }}
                        className="rounded border-border"
                        data-testid="checkbox-quote-whatsapp-same"
                      />
                      <span className="text-xs text-muted-foreground">{t("register.sameAsPhone")}</span>
                    </label>
                  </div>
                  <PhoneCountrySelector
                    selectedCountry={quoteWhatsappCountry}
                    onCountryChange={setQuoteWhatsappCountry}
                    phone={quoteForm.whatsapp}
                    onPhoneChange={(val) => setQuoteForm({ ...quoteForm, whatsapp: val })}
                    data-testid="input-quote-whatsapp"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("landing.quoteClientType")}</Label>
                    <Select
                      value={quoteForm.clientType}
                      onValueChange={(v) => setQuoteForm({ ...quoteForm, clientType: v })}
                    >
                      <SelectTrigger data-testid="select-quote-client-type">
                        <SelectValue placeholder={t("landing.quoteSelectType")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="business">{t("landing.quoteBusiness")}</SelectItem>
                        <SelectItem value="individual">{t("landing.quoteIndividual")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("landing.quoteHasInvoice")}</Label>
                    <Select
                      value={quoteForm.hasInvoice}
                      onValueChange={(v) => setQuoteForm({ ...quoteForm, hasInvoice: v })}
                    >
                      <SelectTrigger data-testid="select-quote-invoice">
                        <SelectValue placeholder={t("landing.quoteSelectInvoice")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">{t("landing.quoteInvoiceYes")}</SelectItem>
                        <SelectItem value="no">{t("landing.quoteInvoiceNo")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-3 p-4 border rounded-md bg-muted/30">
                  <Label className="text-base font-semibold">{t("landing.quoteCargoInfo")}</Label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.quoteWeight")}</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.1"
                        value={quoteForm.cargoWeight}
                        onChange={(e) => setQuoteForm({ ...quoteForm, cargoWeight: e.target.value })}
                        placeholder={t("landing.quoteWeightPlaceholder")}
                        data-testid="input-quote-weight"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.quoteInvoiceValue").replace("{currency}", currencySymbol)}</Label>
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={quoteForm.invoiceValue}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^\d,]/g, "");
                          const parts = raw.split(",");
                          const formatted = parts.length > 1
                            ? parts[0] + "," + parts[1].slice(0, 2)
                            : raw;
                          setQuoteForm({ ...quoteForm, invoiceValue: formatted });
                        }}
                        placeholder={t("landing.quoteInvoiceValuePlaceholder")}
                        data-testid="input-quote-invoice-value"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">{t("landing.quoteDimensions")}</Label>
                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        type="number"
                        min="0"
                        value={quoteForm.cargoLength}
                        onChange={(e) => setQuoteForm({ ...quoteForm, cargoLength: e.target.value })}
                        placeholder={t("landing.quoteLengthPlaceholder")}
                        data-testid="input-quote-length"
                      />
                      <Input
                        type="number"
                        min="0"
                        value={quoteForm.cargoWidth}
                        onChange={(e) => setQuoteForm({ ...quoteForm, cargoWidth: e.target.value })}
                        placeholder={t("landing.quoteWidthPlaceholder")}
                        data-testid="input-quote-width"
                      />
                      <Input
                        type="number"
                        min="0"
                        value={quoteForm.cargoHeight}
                        onChange={(e) => setQuoteForm({ ...quoteForm, cargoHeight: e.target.value })}
                        placeholder={t("landing.quoteHeightPlaceholder")}
                        data-testid="input-quote-height"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">{t("landing.quoteDescription")}</Label>
                    <Input
                      value={quoteForm.cargoDescription}
                      onChange={(e) => setQuoteForm({ ...quoteForm, cargoDescription: e.target.value })}
                      placeholder={t("landing.quoteDescriptionPlaceholder")}
                      data-testid="input-quote-description"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">{t("landing.quoteCargoPhoto")}</Label>
                    <p className="text-xs text-muted-foreground/70">{t("landing.quoteCargoPhotoHint")}</p>
                    <input
                      ref={cargoPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCargoPhotoUpload}
                      data-testid="input-quote-cargo-photo-file"
                    />
                    {quoteForm.cargoPhotoUrl ? (
                      <div className="relative inline-block">
                        <img
                          src={quoteForm.cargoPhotoUrl}
                          alt="Cargo"
                          className="w-32 h-32 object-cover rounded-lg border border-border"
                          data-testid="img-quote-cargo-photo"
                        />
                        <button
                          type="button"
                          onClick={() => setQuoteForm(prev => ({ ...prev, cargoPhotoUrl: "" }))}
                          className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full w-6 h-6 flex items-center justify-center shadow-md hover:opacity-80 transition-opacity"
                          data-testid="button-remove-cargo-photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cargoPhotoUploading}
                        onClick={() => cargoPhotoInputRef.current?.click()}
                        data-testid="button-upload-cargo-photo"
                      >
                        {cargoPhotoUploading ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t("landing.quoteCargoPhotoUploading")}</>
                        ) : (
                          <><Camera className="w-4 h-4 mr-2" />{t("landing.quoteCargoPhotoButton")}</>
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-3 p-4 border rounded-md">
                  <Label className="text-base font-semibold">{t("landing.quotePickup")}</Label>
                  <LocationInput
                    value={quoteForm.pickupLocation}
                    onChange={(address) => setQuoteForm(prev => ({ ...prev, pickupLocation: address }))}
                    onAddressDetails={(details) => setQuoteForm(prev => ({
                      ...prev,
                      pickupNeighborhood: details.neighborhood || prev.pickupNeighborhood,
                      pickupCity: details.city || prev.pickupCity,
                      pickupState: details.state || prev.pickupState,
                      pickupPostalCode: details.postalCode ? applyPostalCodeMask(details.postalCode) : prev.pickupPostalCode,
                    }))}
                    placeholder={regional.addressPlaceholder}
                    data-testid="input-quote-pickup"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.addressNumber")}</Label>
                      <Input
                        value={quoteForm.pickupNumber}
                        onChange={(e) => setQuoteForm({ ...quoteForm, pickupNumber: e.target.value })}
                        placeholder={t("landing.addressNumberPlaceholder")}
                        data-testid="input-quote-pickup-number"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.addressNeighborhood")}</Label>
                      <Input
                        value={quoteForm.pickupNeighborhood}
                        onChange={(e) => setQuoteForm({ ...quoteForm, pickupNeighborhood: e.target.value })}
                        placeholder={t("landing.addressNeighborhoodPlaceholder")}
                        data-testid="input-quote-pickup-neighborhood"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">{t("landing.addressComplement")}</Label>
                    <Input
                      value={quoteForm.pickupComplement}
                      onChange={(e) => setQuoteForm({ ...quoteForm, pickupComplement: e.target.value })}
                      placeholder={t("landing.addressComplementPlaceholder")}
                      data-testid="input-quote-pickup-complement"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{regional.cityLabel}</Label>
                      <Input
                        value={quoteForm.pickupCity}
                        onChange={(e) => setQuoteForm({ ...quoteForm, pickupCity: e.target.value })}
                        placeholder={regional.cityLabel}
                        required
                        data-testid="input-quote-pickup-city"
                      />
                    </div>
                    {regional.hasStateField ? (
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{regional.stateLabel}</Label>
                        <Input
                          value={quoteForm.pickupState}
                          onChange={(e) => setQuoteForm({ ...quoteForm, pickupState: e.target.value })}
                          placeholder={regional.statePlaceholder}
                          data-testid="input-quote-pickup-state"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{regional.postalCodeLabel}</Label>
                        <Input
                          value={quoteForm.pickupPostalCode}
                          onChange={(e) => setQuoteForm({ ...quoteForm, pickupPostalCode: applyPostalCodeMask(e.target.value) })}
                          placeholder={regional.postalCodePlaceholder}
                          data-testid="input-quote-pickup-postal"
                        />
                      </div>
                    )}
                  </div>
                  {regional.hasStateField && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{regional.postalCodeLabel}</Label>
                      <Input
                        value={quoteForm.pickupPostalCode}
                        onChange={(e) => setQuoteForm({ ...quoteForm, pickupPostalCode: applyPostalCodeMask(e.target.value) })}
                        placeholder={regional.postalCodePlaceholder}
                        data-testid="input-quote-pickup-postal"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-3 p-4 border rounded-md">
                  <Label className="text-base font-semibold">{t("landing.quoteDelivery")}</Label>
                  <LocationInput
                    value={quoteForm.deliveryLocation}
                    onChange={(address) => setQuoteForm(prev => ({ ...prev, deliveryLocation: address }))}
                    onAddressDetails={(details) => setQuoteForm(prev => ({
                      ...prev,
                      deliveryNeighborhood: details.neighborhood || prev.deliveryNeighborhood,
                      deliveryCity: details.city || prev.deliveryCity,
                      deliveryState: details.state || prev.deliveryState,
                      deliveryPostalCode: details.postalCode ? applyPostalCodeMask(details.postalCode) : prev.deliveryPostalCode,
                    }))}
                    placeholder={regional.addressPlaceholder}
                    data-testid="input-quote-delivery"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.addressNumber")}</Label>
                      <Input
                        value={quoteForm.deliveryNumber}
                        onChange={(e) => setQuoteForm({ ...quoteForm, deliveryNumber: e.target.value })}
                        placeholder={t("landing.addressNumberPlaceholder")}
                        data-testid="input-quote-delivery-number"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("landing.addressNeighborhood")}</Label>
                      <Input
                        value={quoteForm.deliveryNeighborhood}
                        onChange={(e) => setQuoteForm({ ...quoteForm, deliveryNeighborhood: e.target.value })}
                        placeholder={t("landing.addressNeighborhoodPlaceholder")}
                        data-testid="input-quote-delivery-neighborhood"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">{t("landing.addressComplement")}</Label>
                    <Input
                      value={quoteForm.deliveryComplement}
                      onChange={(e) => setQuoteForm({ ...quoteForm, deliveryComplement: e.target.value })}
                      placeholder={t("landing.addressComplementPlaceholder")}
                      data-testid="input-quote-delivery-complement"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{regional.cityLabel}</Label>
                      <Input
                        value={quoteForm.deliveryCity}
                        onChange={(e) => setQuoteForm({ ...quoteForm, deliveryCity: e.target.value })}
                        placeholder={regional.cityLabel}
                        required
                        data-testid="input-quote-delivery-city"
                      />
                    </div>
                    {regional.hasStateField ? (
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{regional.stateLabel}</Label>
                        <Input
                          value={quoteForm.deliveryState}
                          onChange={(e) => setQuoteForm({ ...quoteForm, deliveryState: e.target.value })}
                          placeholder={regional.statePlaceholder}
                          data-testid="input-quote-delivery-state"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{regional.postalCodeLabel}</Label>
                        <Input
                          value={quoteForm.deliveryPostalCode}
                          onChange={(e) => setQuoteForm({ ...quoteForm, deliveryPostalCode: applyPostalCodeMask(e.target.value) })}
                          placeholder={regional.postalCodePlaceholder}
                          data-testid="input-quote-delivery-postal"
                        />
                      </div>
                    )}
                  </div>
                  {regional.hasStateField && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{regional.postalCodeLabel}</Label>
                      <Input
                        value={quoteForm.deliveryPostalCode}
                        onChange={(e) => setQuoteForm({ ...quoteForm, deliveryPostalCode: applyPostalCodeMask(e.target.value) })}
                        placeholder={regional.postalCodePlaceholder}
                        data-testid="input-quote-delivery-postal"
                      />
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={quoteSending}
                  data-testid="button-send-quote"
                >
                  {quoteSending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {t("landing.quoteSending")}
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      {t("landing.quoteSend")}
                    </>
                  )}
                </Button>
              </form>
            </Card>
          ) : null}
        </div>
      </section>

      <footer className="py-8 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <img
            src={maavLogo}
            alt="MAAV Logistics"
            className="h-8 w-auto object-contain opacity-70"
          />
          <div className="flex items-center gap-4">
            <p className="text-sm text-muted-foreground">
              2025 {t("landing.footer")}
            </p>

            {/* Admin Link - Discreto no rodapé */}
            <Link href="/admin/login">
              <div
                className="w-1.5 h-1.5 bg-muted-foreground/30 rounded-full hover:bg-muted-foreground/60 transition-colors cursor-pointer"
                title="Admin Access"
                data-testid="admin-access-dot"
              />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
