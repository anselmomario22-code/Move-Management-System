import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Shield, Loader2, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function AdminSetup() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [secret, setSecret] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBootstrap = async () => {
    if (!secret.trim()) {
      toast({
        title: "Secret required",
        description: "Please enter the admin bootstrap secret.",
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
        throw new Error(data.message || "Bootstrap failed");
      }

      toast({
        title: "Admin access granted",
        description: "You now have admin privileges. Redirecting to admin dashboard...",
      });

      setTimeout(() => {
        window.location.replace("/admin");
      }, 1000);
    } catch (err) {
      toast({
        title: "Access denied",
        description: err instanceof Error ? err.message : "Invalid secret or admin already exists.",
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
            <h2 className="text-xl font-bold mb-2">Login Required</h2>
            <p className="text-muted-foreground mb-4">
              You need to be logged in to set up admin access.
            </p>
            <Button
              onClick={() => { window.location.href = "/api/login"; }}
              data-testid="button-login-admin"
            >
              Log In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back-home">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Admin Setup</h1>
          <p className="text-sm text-muted-foreground">Enter the bootstrap secret to gain admin access</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Bootstrap Admin Access
          </CardTitle>
          <CardDescription>
            This is a one-time setup. Enter the admin bootstrap secret to create the first admin account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="admin-secret">Admin Bootstrap Secret</Label>
            <Input
              id="admin-secret"
              type="password"
              placeholder="Enter the secret..."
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
            {isSubmitting ? "Setting up..." : "Activate Admin Access"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
