import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useProfile } from "@/hooks/use-profiles";
import { useTranslation } from "@/lib/i18n";
import { formatAdminCurrency, initExchangeRates } from "@/lib/currency";
import { format } from "date-fns";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";
import {
  FileText,
  Download,
  Loader2,
  Shield,
  Users,
  Truck,
  DollarSign,
  BarChart3,
  Calendar,
  Filter,
} from "lucide-react";
import maavLogoPath from "@assets/MAAV_LOGISTICS_no_background_1772204117048.png";

interface OverviewReport {
  totalMoves: number;
  activeMoves: number;
  completedMoves: number;
  cancelledMoves: number;
  totalDrivers: number;
  activeDrivers: number;
  totalCustomers: number;
  totalRevenue: number;
  avgMovePrice: number;
  topCities: Array<{ city: string; count: number }>;
}

interface MoveReport {
  id: number;
  pickupAddress: string;
  dropoffAddress: string;
  status: string;
  price: number;
  vehicleType: string;
  customerName: string;
  driverName: string;
  createdAt: string;
  city: string;
}

interface DriverReport {
  id: number;
  name: string;
  email: string;
  phone: string;
  vehicleType: string;
  isOnline: boolean;
  isVerified: boolean;
  totalJobs: number;
  completedJobs: number;
  totalEarnings: number;
  rating: number;
  joinedAt: string;
}

interface FinancialReport {
  totalRevenue: number;
  totalPayouts: number;
  platformProfit: number;
  pendingPayments: number;
  transactions: Array<{
    id: number;
    type: string;
    amount: number;
    status: string;
    description: string;
    date: string;
  }>;
  revenueByMonth: Array<{ month: string; revenue: number }>;
}

let logoBase64: string | null = null;

async function loadLogoBase64(): Promise<string> {
  if (logoBase64) return logoBase64;
  try {
    const response = await fetch(maavLogoPath);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        logoBase64 = reader.result as string;
        resolve(logoBase64);
      };
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

function formatDate(dateStr: string): string {
  try {
    return format(new Date(dateStr), "dd-MM-yyyy HH:mm");
  } catch {
    return dateStr;
  }
}

function formatDateShort(dateStr: string): string {
  try {
    return format(new Date(dateStr), "dd-MM-yyyy");
  } catch {
    return dateStr;
  }
}

function addPdfHeader(doc: jsPDF, logo: string, title: string) {
  if (logo) {
    try {
      doc.addImage(logo, "PNG", 14, 10, 40, 15);
    } catch {
      // skip logo if failed
    }
  }
  doc.setFontSize(18);
  doc.setTextColor(40, 40, 40);
  doc.text("MAAV Logistics", 60, 18);
  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text("Part of Your Business", 60, 24);

  doc.setDrawColor(200, 200, 200);
  doc.line(14, 30, doc.internal.pageSize.width - 14, 30);

  doc.setFontSize(14);
  doc.setTextColor(40, 40, 40);
  doc.text(title, 14, 40);

  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  const now = format(new Date(), "dd-MM-yyyy HH:mm");
  doc.text(`Generated: ${now}`, doc.internal.pageSize.width - 14, 40, { align: "right" });

  return 48;
}

function addPdfFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("MAAV Logistics - Confidential", 14, pageHeight - 10);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 10, { align: "right" });
  }
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "completed":
    case "delivered":
      return "default";
    case "pending":
    case "created":
      return "secondary";
    case "cancelled":
      return "destructive";
    default:
      return "outline";
  }
}

export default function AdminReports() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("overview");
  const [movesDateFrom, setMovesDateFrom] = useState("");
  const [movesDateTo, setMovesDateTo] = useState("");
  const [movesStatus, setMovesStatus] = useState("all");

  const isUltraAdmin = profile?.role === "admin" && (profile as any)?.adminLevel === "ultra";

  useEffect(() => { initExchangeRates(); }, []);

  const movesQueryParams = new URLSearchParams();
  if (movesDateFrom) movesQueryParams.set("dateFrom", movesDateFrom);
  if (movesDateTo) movesQueryParams.set("dateTo", movesDateTo);
  if (movesStatus && movesStatus !== "all") movesQueryParams.set("status", movesStatus);
  const movesQueryString = movesQueryParams.toString();
  const movesUrl = `/api/ultra/reports/moves${movesQueryString ? `?${movesQueryString}` : ""}`;

  const { data: overviewData, isLoading: overviewLoading } = useQuery<OverviewReport>({
    queryKey: ["/api/ultra/reports/overview"],
    queryFn: async () => {
      const res = await fetch("/api/ultra/reports/overview", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch overview report");
      const data = await res.json();
      return {
        totalMoves: data.stats?.totalMoves ?? 0,
        activeMoves: data.stats?.activeMoves ?? 0,
        completedMoves: data.stats?.completedMoves ?? 0,
        cancelledMoves: 0,
        totalDrivers: data.driverCount ?? 0,
        activeDrivers: data.stats?.driversOnline ?? 0,
        totalCustomers: data.customerCount ?? 0,
        totalRevenue: data.financialSummary?.totalRevenue ?? 0,
        avgMovePrice: (data.stats?.totalMoves ?? 0) > 0
          ? Math.round((data.financialSummary?.totalRevenue ?? 0) / data.stats.totalMoves)
          : 0,
        topCities: [],
      } as OverviewReport;
    },
    enabled: isUltraAdmin && activeTab === "overview",
  });

  const { data: movesData, isLoading: movesLoading } = useQuery<MoveReport[]>({
    queryKey: ["/api/ultra/reports/moves", movesDateFrom, movesDateTo, movesStatus],
    queryFn: async () => {
      const res = await fetch(movesUrl, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch moves report");
      const data = await res.json();
      const moves = Array.isArray(data) ? data : (data.moves ?? []);
      return moves.map((m: any) => ({
        ...m,
        vehicleType: typeof m.vehicleType === "object" && m.vehicleType ? (m.vehicleType.name || m.vehicleType.type || "") : (m.vehicleType ?? ""),
      })) as MoveReport[];
    },
    enabled: isUltraAdmin && activeTab === "moves",
  });

  const { data: driversData, isLoading: driversLoading } = useQuery<DriverReport[]>({
    queryKey: ["/api/ultra/reports/drivers"],
    queryFn: async () => {
      const res = await fetch("/api/ultra/reports/drivers", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch drivers report");
      const data = await res.json();
      const drivers = Array.isArray(data) ? data : (data.drivers ?? []);
      return drivers.map((d: any) => ({
        id: d.id ?? 0,
        name: d.name ?? "",
        email: d.email ?? "",
        phone: d.phone ?? "",
        vehicleType: typeof d.vehicleType === "object" && d.vehicleType ? (d.vehicleType.name || d.vehicleType.type || "") : (d.vehicleType ?? ""),
        isOnline: d.isAvailable ?? d.isOnline ?? false,
        isVerified: d.verificationStatus === "approved" || d.isVerified === true,
        totalJobs: d.totalMoves ?? d.totalJobs ?? 0,
        completedJobs: d.completedJobs ?? 0,
        totalEarnings: d.totalEarnings ?? 0,
        rating: d.rating ?? 0,
        joinedAt: d.joinedAt ?? d.createdAt ?? "",
      })) as DriverReport[];
    },
    enabled: isUltraAdmin && activeTab === "drivers",
  });

  const { data: financialData, isLoading: financialLoading } = useQuery<FinancialReport>({
    queryKey: ["/api/ultra/reports/financial"],
    queryFn: async () => {
      const res = await fetch("/api/ultra/reports/financial", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch financial report");
      const data = await res.json();
      const transactions = (data.transactions ?? []).map((tx: any) => ({
        id: tx.id ?? 0,
        type: tx.type ?? "",
        amount: tx.amount ?? 0,
        status: tx.status ?? "",
        description: tx.description ?? "",
        date: tx.date ?? tx.createdAt ?? "",
      }));
      return {
        totalRevenue: data.summary?.totalRevenue ?? 0,
        totalPayouts: data.summary?.totalWithdrawals ?? 0,
        platformProfit: data.summary?.platformBalance ?? 0,
        pendingPayments: data.summary?.pendingWithdrawals ?? 0,
        transactions,
        revenueByMonth: [],
      } as FinancialReport;
    },
    enabled: isUltraAdmin && activeTab === "financial",
  });

  const generateOverviewPdf = useCallback(async () => {
    if (!overviewData) return;
    const logo = await loadLogoBase64();
    const doc = new jsPDF();
    const startY = addPdfHeader(doc, logo, t("reports.overviewReport"));

    (doc as any).autoTable({
      startY,
      head: [[t("reports.metric"), t("reports.value")]],
      body: [
        [t("reports.totalMoves"), String(overviewData.totalMoves)],
        [t("reports.activeMoves"), String(overviewData.activeMoves)],
        [t("reports.completedMoves"), String(overviewData.completedMoves)],
        [t("reports.cancelledMoves"), String(overviewData.cancelledMoves)],
        [t("reports.totalDrivers"), String(overviewData.totalDrivers)],
        [t("reports.activeDrivers"), String(overviewData.activeDrivers)],
        [t("reports.totalCustomers"), String(overviewData.totalCustomers)],
        [t("reports.totalRevenue"), formatAdminCurrency(overviewData.totalRevenue ?? 0)],
        [t("reports.avgMovePrice"), formatAdminCurrency(overviewData.avgMovePrice ?? 0)],
      ],
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
    });

    if (overviewData.topCities && overviewData.topCities.length > 0) {
      const prevTableEndY = (doc as any).lastAutoTable?.finalY || startY + 60;
      doc.setFontSize(12);
      doc.setTextColor(40, 40, 40);
      doc.text(t("reports.topCities"), 14, prevTableEndY + 10);

      (doc as any).autoTable({
        startY: prevTableEndY + 15,
        head: [[t("reports.city"), t("reports.moveCount")]],
        body: overviewData.topCities.map((c) => [c.city, String(c.count)]),
        theme: "striped",
        headStyles: { fillColor: [41, 128, 185] },
      });
    }

    addPdfFooter(doc);
    doc.save("maav-overview-report.pdf");
  }, [overviewData, t]);

  const generateMovesPdf = useCallback(async () => {
    if (!movesData || movesData.length === 0) return;
    const logo = await loadLogoBase64();
    const doc = new jsPDF("landscape");
    const startY = addPdfHeader(doc, logo, t("reports.movesReport"));

    (doc as any).autoTable({
      startY,
      head: [[
        "ID",
        t("reports.pickup"),
        t("reports.dropoff"),
        t("reports.status"),
        t("reports.price"),
        t("reports.vehicle"),
        t("reports.customer"),
        t("reports.driver"),
        t("reports.date"),
      ]],
      body: movesData.map((m) => [
        String(m.id),
        m.pickupAddress || "-",
        m.dropoffAddress || "-",
        m.status,
        formatAdminCurrency(m.price ?? 0),
        m.vehicleType || "-",
        m.customerName || "-",
        m.driverName || "-",
        formatDate(m.createdAt),
      ]),
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 7 },
    });

    addPdfFooter(doc);
    doc.save("maav-moves-report.pdf");
  }, [movesData, t]);

  const generateDriversPdf = useCallback(async () => {
    if (!driversData || driversData.length === 0) return;
    const logo = await loadLogoBase64();
    const doc = new jsPDF("landscape");
    const startY = addPdfHeader(doc, logo, t("reports.driversReport"));

    (doc as any).autoTable({
      startY,
      head: [[
        "ID",
        t("reports.name"),
        t("reports.email"),
        t("reports.phone"),
        t("reports.vehicle"),
        t("reports.status"),
        t("reports.totalJobs"),
        t("reports.completedJobs"),
        t("reports.earnings"),
        t("reports.rating"),
        t("reports.joinedDate"),
      ]],
      body: driversData.map((d) => [
        String(d.id),
        d.name,
        d.email || "-",
        d.phone || "-",
        d.vehicleType || "-",
        d.isOnline ? t("common.online") : t("common.offline"),
        String(d.totalJobs),
        String(d.completedJobs),
        formatAdminCurrency(d.totalEarnings ?? 0),
        d.rating ? String(d.rating.toFixed(1)) : "-",
        formatDateShort(d.joinedAt),
      ]),
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 7 },
    });

    addPdfFooter(doc);
    doc.save("maav-drivers-report.pdf");
  }, [driversData, t]);

  const generateFinancialPdf = useCallback(async () => {
    if (!financialData) return;
    const logo = await loadLogoBase64();
    const doc = new jsPDF();
    const startY = addPdfHeader(doc, logo, t("reports.financialReport"));

    (doc as any).autoTable({
      startY,
      head: [[t("reports.metric"), t("reports.value")]],
      body: [
        [t("reports.totalRevenue"), formatAdminCurrency(financialData.totalRevenue ?? 0)],
        [t("reports.totalPayouts"), formatAdminCurrency(financialData.totalPayouts ?? 0)],
        [t("reports.platformProfit"), formatAdminCurrency(financialData.platformProfit ?? 0)],
        [t("reports.pendingPayments"), formatAdminCurrency(financialData.pendingPayments ?? 0)],
      ],
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
    });

    if (financialData.transactions && financialData.transactions.length > 0) {
      const prevY = (doc as any).lastAutoTable?.finalY || startY + 40;
      doc.setFontSize(12);
      doc.setTextColor(40, 40, 40);
      doc.text(t("reports.recentTransactions"), 14, prevY + 10);

      (doc as any).autoTable({
        startY: prevY + 15,
        head: [["ID", t("reports.type"), t("reports.amount"), t("reports.status"), t("reports.description"), t("reports.date")]],
        body: financialData.transactions.map((tx) => [
          String(tx.id),
          tx.type,
          formatAdminCurrency(tx.amount ?? 0),
          tx.status,
          tx.description || "-",
          formatDate(tx.date),
        ]),
        theme: "striped",
        headStyles: { fillColor: [41, 128, 185] },
        styles: { fontSize: 8 },
      });
    }

    if (financialData.revenueByMonth && financialData.revenueByMonth.length > 0) {
      const prevY = (doc as any).lastAutoTable?.finalY || startY + 80;
      doc.setFontSize(12);
      doc.setTextColor(40, 40, 40);
      doc.text(t("reports.revenueByMonth"), 14, prevY + 10);

      (doc as any).autoTable({
        startY: prevY + 15,
        head: [[t("reports.month"), t("reports.revenue")]],
        body: financialData.revenueByMonth.map((r) => [r.month, formatAdminCurrency(r.revenue ?? 0)]),
        theme: "striped",
        headStyles: { fillColor: [41, 128, 185] },
      });
    }

    addPdfFooter(doc);
    doc.save("maav-financial-report.pdf");
  }, [financialData, t]);

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isUltraAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 space-y-6">
        <div className="text-center space-y-2">
          <Shield className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-reports-access-denied-title">
            {t("ultra.accessDenied")}
          </h1>
          <p className="text-muted-foreground" data-testid="text-reports-access-denied-desc">
            {t("ultra.accessDeniedDesc")}
          </p>
        </div>
      </div>
    );
  }

  const statusOptions = [
    { value: "all", label: t("admin.allStatuses") },
    { value: "pending", label: t("status.pending") },
    { value: "accepted", label: t("status.accepted") },
    { value: "inProgress", label: t("status.inProgress") },
    { value: "completed", label: t("status.completed") },
    { value: "cancelled", label: t("status.cancelled") },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <RoleSwitchBanner currentRole="admin" />

      <div>
        <h1 className="text-3xl font-bold text-foreground" data-testid="text-reports-title">
          {t("reports.title")}
        </h1>
        <p className="text-muted-foreground mt-1" data-testid="text-reports-desc">
          {t("reports.description")}
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="tabs-reports">
        <TabsList className="grid w-full grid-cols-4" data-testid="tabs-list-reports">
          <TabsTrigger value="overview" data-testid="tab-overview">
            <BarChart3 className="h-4 w-4 mr-2" />
            {t("reports.overview")}
          </TabsTrigger>
          <TabsTrigger value="moves" data-testid="tab-moves">
            <Truck className="h-4 w-4 mr-2" />
            {t("reports.moves")}
          </TabsTrigger>
          <TabsTrigger value="drivers" data-testid="tab-drivers">
            <Users className="h-4 w-4 mr-2" />
            {t("reports.drivers")}
          </TabsTrigger>
          <TabsTrigger value="financial" data-testid="tab-financial">
            <DollarSign className="h-4 w-4 mr-2" />
            {t("reports.financial")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-semibold text-foreground">
              <FileText className="h-5 w-5 inline-block mr-2" />
              {t("reports.overviewReport")}
            </h2>
            <Button
              onClick={generateOverviewPdf}
              disabled={!overviewData || overviewLoading}
              data-testid="button-download-overview-pdf"
            >
              <Download className="h-4 w-4 mr-2" />
              {t("reports.downloadPdf")}
            </Button>
          </div>

          {overviewLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                    <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-7 w-16 bg-muted rounded-md animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : overviewData ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: t("reports.totalMoves"), value: overviewData.totalMoves, testId: "kpi-overview-total-moves" },
                  { label: t("reports.activeMoves"), value: overviewData.activeMoves, testId: "kpi-overview-active-moves" },
                  { label: t("reports.completedMoves"), value: overviewData.completedMoves, testId: "kpi-overview-completed-moves" },
                  { label: t("reports.cancelledMoves"), value: overviewData.cancelledMoves, testId: "kpi-overview-cancelled-moves" },
                  { label: t("reports.totalDrivers"), value: overviewData.totalDrivers, testId: "kpi-overview-total-drivers" },
                  { label: t("reports.activeDrivers"), value: overviewData.activeDrivers, testId: "kpi-overview-active-drivers" },
                  { label: t("reports.totalCustomers"), value: overviewData.totalCustomers, testId: "kpi-overview-total-customers" },
                  { label: t("reports.totalRevenue"), value: formatAdminCurrency(overviewData.totalRevenue ?? 0), testId: "kpi-overview-total-revenue" },
                  { label: t("reports.avgMovePrice"), value: formatAdminCurrency(overviewData.avgMovePrice ?? 0), testId: "kpi-overview-avg-price" },
                ].map((kpi) => (
                  <Card key={kpi.testId} data-testid={kpi.testId}>
                    <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        {kpi.label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-foreground">{kpi.value}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {overviewData.topCities && overviewData.topCities.length > 0 && (
                <Card data-testid="card-top-cities">
                  <CardHeader>
                    <CardTitle className="text-lg">{t("reports.topCities")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {overviewData.topCities.map((city, idx) => (
                        <div
                          key={city.city}
                          className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-b-0"
                          data-testid={`row-top-city-${idx}`}
                        >
                          <span className="text-sm font-medium text-foreground">{city.city}</span>
                          <Badge variant="secondary">{city.count} {t("common.moves")}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-overview-data">
                {t("common.noResults")}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="moves" className="space-y-6 mt-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-semibold text-foreground">
              <Truck className="h-5 w-5 inline-block mr-2" />
              {t("reports.movesReport")}
            </h2>
            <Button
              onClick={generateMovesPdf}
              disabled={!movesData || movesData.length === 0 || movesLoading}
              data-testid="button-download-moves-pdf"
            >
              <Download className="h-4 w-4 mr-2" />
              {t("reports.downloadPdf")}
            </Button>
          </div>

          <Card data-testid="card-moves-filters">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="moves-date-from" className="flex items-center gap-1.5 text-sm">
                    <Calendar className="h-3.5 w-3.5" />
                    {t("admin.dateFrom")}
                  </Label>
                  <Input
                    id="moves-date-from"
                    type="date"
                    value={movesDateFrom}
                    onChange={(e) => setMovesDateFrom(e.target.value)}
                    className="w-40"
                    data-testid="input-moves-date-from"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="moves-date-to" className="flex items-center gap-1.5 text-sm">
                    <Calendar className="h-3.5 w-3.5" />
                    {t("admin.dateTo")}
                  </Label>
                  <Input
                    id="moves-date-to"
                    type="date"
                    value={movesDateTo}
                    onChange={(e) => setMovesDateTo(e.target.value)}
                    className="w-40"
                    data-testid="input-moves-date-to"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-sm">
                    <Filter className="h-3.5 w-3.5" />
                    {t("common.status")}
                  </Label>
                  <Select value={movesStatus} onValueChange={setMovesStatus}>
                    <SelectTrigger className="w-40" data-testid="select-moves-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} data-testid={`select-item-status-${opt.value}`}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setMovesDateFrom("");
                    setMovesDateTo("");
                    setMovesStatus("all");
                  }}
                  data-testid="button-clear-moves-filters"
                >
                  {t("common.clear")}
                </Button>
              </div>
            </CardContent>
          </Card>

          {movesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="h-5 w-full bg-muted rounded-md animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : movesData && movesData.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground" data-testid="text-moves-count">
                {movesData.length} {t("common.moves")} {t("common.total")}
              </p>
              {movesData.map((move) => (
                <Card key={move.id} data-testid={`card-move-report-${move.id}`}>
                  <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground" data-testid={`text-move-id-${move.id}`}>
                          #{move.id}
                        </span>
                        <Badge variant={getStatusVariant(move.status)} data-testid={`badge-move-status-${move.id}`}>
                          {move.status}
                        </Badge>
                        {move.vehicleType && (
                          <Badge variant="outline" data-testid={`badge-move-vehicle-${move.id}`}>
                            {move.vehicleType}
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground truncate" data-testid={`text-move-route-${move.id}`}>
                        {move.pickupAddress || "-"} &rarr; {move.dropoffAddress || "-"}
                      </span>
                      <span className="text-xs text-muted-foreground" data-testid={`text-move-parties-${move.id}`}>
                        {t("reports.customer")}: {move.customerName || "-"} | {t("reports.driver")}: {move.driverName || "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm font-medium text-foreground" data-testid={`text-move-price-${move.id}`}>
                        {formatAdminCurrency(move.price ?? 0)}
                      </span>
                      <span className="text-xs text-muted-foreground" data-testid={`text-move-date-${move.id}`}>
                        {formatDate(move.createdAt)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-moves-data">
                {t("common.noResults")}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="drivers" className="space-y-6 mt-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-semibold text-foreground">
              <Users className="h-5 w-5 inline-block mr-2" />
              {t("reports.driversReport")}
            </h2>
            <Button
              onClick={generateDriversPdf}
              disabled={!driversData || driversData.length === 0 || driversLoading}
              data-testid="button-download-drivers-pdf"
            >
              <Download className="h-4 w-4 mr-2" />
              {t("reports.downloadPdf")}
            </Button>
          </div>

          {driversLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="h-5 w-full bg-muted rounded-md animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : driversData && driversData.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground" data-testid="text-drivers-count">
                {driversData.length} {t("reports.drivers")}
              </p>
              {driversData.map((driver) => (
                <Card key={driver.id} data-testid={`card-driver-report-${driver.id}`}>
                  <CardContent className="flex flex-row flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground" data-testid={`text-driver-name-${driver.id}`}>
                          {driver.name}
                        </span>
                        <Badge variant={driver.isOnline ? "default" : "secondary"} data-testid={`badge-driver-status-${driver.id}`}>
                          {driver.isOnline ? t("common.online") : t("common.offline")}
                        </Badge>
                        {driver.isVerified && (
                          <Badge variant="outline" data-testid={`badge-driver-verified-${driver.id}`}>
                            {t("common.verified")}
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground" data-testid={`text-driver-contact-${driver.id}`}>
                        {driver.email || "-"} | {driver.phone || "-"}
                      </span>
                      <span className="text-xs text-muted-foreground" data-testid={`text-driver-vehicle-${driver.id}`}>
                        {t("reports.vehicle")}: {driver.vehicleType || "-"} | {t("reports.joinedDate")}: {formatDateShort(driver.joinedAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="text-center">
                        <div className="text-lg font-bold text-foreground" data-testid={`text-driver-jobs-${driver.id}`}>
                          {driver.completedJobs}/{driver.totalJobs}
                        </div>
                        <div className="text-xs text-muted-foreground">{t("reports.jobs")}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-foreground" data-testid={`text-driver-earnings-${driver.id}`}>
                          {formatAdminCurrency(driver.totalEarnings ?? 0)}
                        </div>
                        <div className="text-xs text-muted-foreground">{t("reports.earnings")}</div>
                      </div>
                      {driver.rating > 0 && (
                        <div className="text-center">
                          <div className="text-lg font-bold text-foreground" data-testid={`text-driver-rating-${driver.id}`}>
                            {driver.rating.toFixed(1)}
                          </div>
                          <div className="text-xs text-muted-foreground">{t("reports.rating")}</div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-drivers-data">
                {t("common.noResults")}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="financial" className="space-y-6 mt-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-semibold text-foreground">
              <DollarSign className="h-5 w-5 inline-block mr-2" />
              {t("reports.financialReport")}
            </h2>
            <Button
              onClick={generateFinancialPdf}
              disabled={!financialData || financialLoading}
              data-testid="button-download-financial-pdf"
            >
              <Download className="h-4 w-4 mr-2" />
              {t("reports.downloadPdf")}
            </Button>
          </div>

          {financialLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                    <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-7 w-20 bg-muted rounded-md animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : financialData ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: t("reports.totalRevenue"), value: formatAdminCurrency(financialData.totalRevenue ?? 0), testId: "kpi-financial-revenue" },
                  { label: t("reports.totalPayouts"), value: formatAdminCurrency(financialData.totalPayouts ?? 0), testId: "kpi-financial-payouts" },
                  { label: t("reports.platformProfit"), value: formatAdminCurrency(financialData.platformProfit ?? 0), testId: "kpi-financial-profit" },
                  { label: t("reports.pendingPayments"), value: formatAdminCurrency(financialData.pendingPayments ?? 0), testId: "kpi-financial-pending" },
                ].map((kpi) => (
                  <Card key={kpi.testId} data-testid={kpi.testId}>
                    <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        {kpi.label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-foreground">{kpi.value}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {financialData.transactions && financialData.transactions.length > 0 && (
                <Card data-testid="card-financial-transactions">
                  <CardHeader>
                    <CardTitle className="text-lg">{t("reports.recentTransactions")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {financialData.transactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex flex-row flex-wrap items-center justify-between gap-3 py-2 border-b border-border last:border-b-0"
                          data-testid={`row-financial-tx-${tx.id}`}
                        >
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-foreground">#{tx.id}</span>
                              <Badge variant="outline">{tx.type}</Badge>
                            </div>
                            <span className="text-sm text-muted-foreground truncate">{tx.description || "-"}</span>
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-sm font-medium text-foreground">{formatAdminCurrency(tx.amount ?? 0)}</span>
                            <Badge variant={getStatusVariant(tx.status)}>{tx.status}</Badge>
                            <span className="text-xs text-muted-foreground">{formatDate(tx.date)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {financialData.revenueByMonth && financialData.revenueByMonth.length > 0 && (
                <Card data-testid="card-revenue-by-month">
                  <CardHeader>
                    <CardTitle className="text-lg">{t("reports.revenueByMonth")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {financialData.revenueByMonth.map((item, idx) => (
                        <div
                          key={item.month}
                          className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-b-0"
                          data-testid={`row-revenue-month-${idx}`}
                        >
                          <span className="text-sm font-medium text-foreground">{item.month}</span>
                          <span className="text-sm font-bold text-foreground">{formatAdminCurrency(item.revenue ?? 0)}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground" data-testid="text-no-financial-data">
                {t("common.noResults")}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
