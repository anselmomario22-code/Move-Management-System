import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Shield, Loader2, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";

export default function AdminSetup() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [secret, setSecret] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBootstrap = async () => {
    if (!secret.trim()) {
      toast({
        title: t("adminSetup.secretRequired"),
        description: t("adminSetup.enterSecret"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: secret.trim() }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t("common.tryAgain"));
      }

      toast({
        title: t("adminSetup.granted"),
        description: t("adminSetup.grantedDesc"),
      });

      setTimeout(() => {
        window.location.replace("/admin");
      }, 1000);
    } catch (err) {
      toast({
        title: t("adminSetup.denied"),
        description: err instanceof Error ? err.message : t("adminSetup.invalidSecret"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <Card>
          <CardContent className="p-8">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">{t("adminSetup.loginRequired")}</h2>
            <p className="text-muted-foreground mb-4">
              {t("adminSetup.loginRequiredDesc")}
            </p>
            <Button
              onClick={() => { window.location.href = "/api/login"; }}
              data-testid="button-login-admin"
            >
              {t("adminSetup.logIn")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="sm" data-testid="button-back-home" className="gap-1.5" onClick={() => setLocation("/")}>
          <ArrowLeft className="w-5 h-5" />
          {t("common.backToHomePage")}
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{t("adminSetup.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("adminSetup.subtitle")}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            {t("adminSetup.bootstrapAccess")}
          </CardTitle>
          <CardDescription>
            {t("adminSetup.bootstrapDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="admin-secret">{t("adminSetup.secretLabel")}</Label>
            <Input
              id="admin-secret"
              type="password"
              placeholder={t("adminSetup.secretPlaceholder")}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleBootstrap()}
              data-testid="input-admin-secret"
            />
          </div>
          <Button
            onClick={handleBootstrap}
            disabled={isSubmitting || !secret.trim()}
            className="w-full"
            data-testid="button-bootstrap-admin"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Shield className="w-4 h-4 mr-2" />
            )}
            {isSubmitting ? t("adminSetup.settingUp") : t("adminSetup.activate")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
