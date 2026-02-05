import type { Request, Response, NextFunction } from "express";
import { storage } from "./storage";

export function isAdmin(req: any, res: Response, next: NextFunction) {
  if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const userId = req.user.claims.sub;
  storage.getProfile(userId).then(profile => {
    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  }).catch(() => {
    return res.status(500).json({ message: "Error checking admin access" });
  });
}

export async function bootstrapAdmin(userId: string): Promise<boolean> {
  const secret = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!secret) return false;

  const adminExists = await storage.adminExists();
  if (adminExists) return false;

  const profile = await storage.getProfile(userId);
  if (profile) {
    await storage.updateProfile(userId, { role: 'admin', activeRole: 'admin' as any });
  }
  return true;
}
