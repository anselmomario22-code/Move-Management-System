import { useProfile } from "@/hooks/use-profiles";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { data: profile, isLoading } = useProfile();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && profile && profile.role !== "admin") {
      setLocation("/dashboard");
    }
  }, [profile, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile || profile.role !== "admin") {
    return null;
  }

  return <>{children}</>;
}
