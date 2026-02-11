import { useMoves } from "@/hooks/use-moves";
import { MoveCard } from "@/components/MoveCard";
import { Button } from "@/components/ui/button";
import { Plus, PackageOpen, LogIn } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profiles";
import { Card, CardContent } from "@/components/ui/card";
import { RoleSwitchBanner } from "@/components/RoleSwitchBanner";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: moves, isLoading } = useMoves();
  const { t } = useTranslation();

  if (!user || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card className="max-w-lg mx-auto">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <PackageOpen className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold" data-testid="text-login-prompt">{t("customer.myMoves")}</h2>
            <p className="text-muted-foreground text-sm">
              {t("customer.loginToViewMoves")}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={() => { window.location.href = "/api/login"; }}
                data-testid="button-login-dashboard"
              >
                <LogIn className="w-4 h-4 mr-2" />
                {t("nav.login")}
              </Button>
              <Link href="/book">
                <Button variant="outline" className="w-full" data-testid="button-browse-booking">
                  {t("customer.bookAMove")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded-lg" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-muted rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const activeMoves = moves?.filter(m => ['pending', 'accepted', 'in_progress'].includes(m.status));
  const pastMoves = moves?.filter(m => ['completed', 'cancelled'].includes(m.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <RoleSwitchBanner currentRole="customer" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground" data-testid="text-page-title">{t("customer.myMoves")}</h1>
          <p className="text-muted-foreground mt-1">{t("customer.myMovesDesc")}</p>
        </div>
        <Link href="/book">
          <Button size="lg" className="shadow-lg shadow-primary/25 hover:shadow-xl transition-all" data-testid="button-book-move">
            <Plus className="w-5 h-5 mr-2" />
            {t("customer.bookAMove")}
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="active" className="rounded-lg" data-testid="tab-active">{t("customer.activeMoves")}</TabsTrigger>
          <TabsTrigger value="past" className="rounded-lg" data-testid="tab-past">{t("customer.pastHistory")}</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          {activeMoves && activeMoves.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeMoves.map((move) => (
                <MoveCard key={move.id} move={move} showTrack />
              ))}
            </div>
          ) : (
            <EmptyState 
              title={t("customer.noActiveMoves")} 
              description={t("customer.noActiveMovesDesc")}
              buttonText={t("customer.bookAMove")}
            />
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-6">
          {pastMoves && pastMoves.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastMoves.map((move) => (
                <MoveCard key={move.id} move={move} />
              ))}
            </div>
          ) : (
            <EmptyState 
              title={t("customer.noPastMoves")} 
              description={t("customer.noPastMovesDesc")}
              buttonText={t("customer.bookAMove")}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ title, description, buttonText }: { title: string, description: string, buttonText: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 bg-muted/20 border-2 border-dashed border-border/60 rounded-3xl text-center">
      <div className="bg-muted p-4 rounded-full mb-4">
        <PackageOpen className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-bold text-foreground">{title}</h3>
      <p className="text-muted-foreground max-w-sm mt-2 mb-6">{description}</p>
      <Link href="/book">
        <Button variant="outline">{buttonText}</Button>
      </Link>
    </div>
  );
}
