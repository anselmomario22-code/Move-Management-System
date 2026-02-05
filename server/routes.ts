import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // === Profiles ===
  
  app.get(api.profiles.me.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    res.json(profile);
  });

  app.post(api.profiles.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.profiles.create.input.parse(req.body);
      
      // Check if profile exists
      const existing = await storage.getProfile(userId);
      if (existing) {
        return res.status(400).json({ message: "Profile already exists" });
      }

      const profile = await storage.createProfile(userId, input);
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.profiles.update.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.profiles.update.input.parse(req.body);
    const updated = await storage.updateProfile(userId, input);
    res.json(updated);
  });

  // === Moves ===

  app.get(api.moves.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile) return res.status(404).json({ message: "Complete your profile first" });

    // Filter by role automatically
    const moves = await storage.getMovesByProfile(profile.id, profile.role as any);
    res.json(moves);
  });

  app.get(api.moves.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: "Move not found" });
    res.json(move);
  });

  app.post(api.moves.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile || profile.role !== 'customer') {
      return res.status(403).json({ message: "Only customers can book moves" });
    }

    const input = api.moves.create.input.parse(req.body);
    
    // Add logic to calculate price if not provided (mock)
    // For now trust the input or set default
    const moveData = {
      ...input,
      customerId: profile.id,
      price: input.price || 10000, // Default $100
      status: 'open' as const
    };

    const move = await storage.createMove(moveData);
    res.status(201).json(move);
  });

  app.post(api.moves.accept.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile || profile.role !== 'driver') {
      return res.status(403).json({ message: "Only drivers can accept moves" });
    }

    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);

    if (!move) return res.status(404).json({ message: "Move not found" });
    if (move.status !== 'open') return res.status(400).json({ message: "Move already taken" });

    const updated = await storage.updateMove(id, {
      driverId: profile.id,
      status: 'accepted'
    });

    res.json(updated);
  });

  app.patch(api.moves.updateStatus.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    const input = api.moves.updateStatus.input.parse(req.body);

    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: "Move not found" });

    // Validate permission
    // Driver can update to in_progress/completed
    // Customer can cancel?
    // Admin can do anything
    
    if (profile?.role === 'driver' && move.driverId !== profile.id) {
       return res.status(403).json({ message: "Not your job" });
    }
    
    const updated = await storage.updateMove(id, { status: input.status as any });
    res.json(updated);
  });

  return httpServer;
}
