import type { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { ULTRA_ADMIN_EMAIL } from "@shared/schema";

export function isAdmin(req: any, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const userId = req.user.claims?.sub || req.user.id;
  storage.getProfile(userId).then(profile => {
    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }
    (req as any).adminProfile = profile;
    next();
  }).catch(() => {
    return res.status(500).json({ message: "Error checking admin access" });
  });
}

export function isAdminMaster(req: any, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const userId = req.user.claims?.sub || req.user.id;
  storage.getProfile(userId).then(profile => {
    if (!profile || profile.role !== 'admin' || (profile.adminLevel !== 'master' && profile.adminLevel !== 'ultra')) {
      return res.status(403).json({ message: "Admin Master access required" });
    }
    (req as any).adminProfile = profile;
    next();
  }).catch(() => {
    return res.status(500).json({ message: "Error checking admin access" });
  });
}

export function isUltraAdmin(req: any, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const userId = req.user.claims?.sub || req.user.id;
  storage.getProfile(userId).then(async (profile) => {
    if (!profile || profile.role !== 'admin' || profile.adminLevel !== 'ultra') {
      return res.status(403).json({ message: "Ultra Admin Master access required" });
    }
    const userEmail = profile.user?.email;
    if (!userEmail) {
      return res.status(403).json({ message: "Ultra Admin Master access required" });
    }
    (req as any).adminProfile = profile;
    next();
  }).catch(() => {
    return res.status(500).json({ message: "Error checking ultra admin access" });
  });
}

export function hasAdminPermission(permission: string) {
  return (req: any, res: Response, next: NextFunction) => {
    const profile = (req as any).adminProfile;
    if (!profile) {
      return res.status(403).json({ message: "Admin access required" });
    }
    if (profile.adminLevel === 'ultra' || profile.adminLevel === 'master') {
      return next();
    }
    const perms = profile.adminPermissions || [];
    if (perms.includes(permission)) {
      return next();
    }
    return res.status(403).json({ message: `Permission '${permission}' required` });
  };
}
