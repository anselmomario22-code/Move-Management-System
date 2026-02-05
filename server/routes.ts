import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";
import { db } from "./db";
import { vehicleTypes } from "@shared/schema";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";

const uploadStorage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${randomUUID()}${ext}`);
  }
});

const upload = multer({ 
  storage: uploadStorage, 
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

function stripBase64FromMove(move: any) {
  if (!move) return move;
  const result = { ...move };
  if (result.proofPhotoUrl && result.proofPhotoUrl.startsWith('data:')) {
    result.proofPhotoUrl = '[base64-data]';
  }
  if (result.signatureUrl && result.signatureUrl.startsWith('data:')) {
    result.signatureUrl = '[base64-data]';
  }
  return result;
}

async function seedVehicleTypes() {
  const existing = await storage.getVehicleTypes();
  if (existing.length === 0) {
    const vehicleData = [
      { type: 'motorcycle' as const, name: 'Motorcycle', description: 'Small packages, documents', maxWeight: 20, maxVolume: '40x40x40 cm', basePrice: 500, pricePerKm: 50, icon: 'bike' },
      { type: 'sedan' as const, name: 'Sedan', description: 'Small items, luggage', maxWeight: 100, maxVolume: '1.2m x 0.8m x 0.5m', basePrice: 1000, pricePerKm: 100, icon: 'car' },
      { type: 'minivan' as const, name: 'Minivan', description: 'Furniture, appliances', maxWeight: 500, maxVolume: '2m x 1.2m x 1m', basePrice: 2000, pricePerKm: 150, icon: 'truck' },
      { type: 'panelvan' as const, name: 'Panel Van', description: 'Office moves, medium loads', maxWeight: 1000, maxVolume: '3m x 1.5m x 1.5m', basePrice: 3500, pricePerKm: 200, icon: 'truck' },
      { type: 'light_truck' as const, name: 'Light Truck', description: 'Home moves, large items', maxWeight: 2000, maxVolume: '4m x 2m x 2m', basePrice: 5000, pricePerKm: 300, icon: 'truck' },
      { type: 'medium_truck' as const, name: 'Medium Truck', description: 'Full home relocations', maxWeight: 5000, maxVolume: '6m x 2.5m x 2.5m', basePrice: 8000, pricePerKm: 400, icon: 'truck' },
      { type: 'heavy_truck' as const, name: 'Heavy Truck', description: 'Commercial, industrial', maxWeight: 10000, maxVolume: '8m x 2.5m x 3m', basePrice: 15000, pricePerKm: 600, icon: 'truck' },
    ];
    
    for (const vt of vehicleData) {
      await db.insert(vehicleTypes).values(vt);
    }
    console.log('Seeded vehicle types');
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Serve uploaded files
  const express = await import('express');
  app.use('/uploads', express.default.static('uploads'));

  // Seed data
  await seedVehicleTypes();

  // === File Upload ===
  app.post('/api/upload', isAuthenticated, upload.single('file'), (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  });

  // === Vehicle Types ===
  app.get(api.vehicleTypes.list.path, async (req, res) => {
    const types = await storage.getVehicleTypes();
    res.json(types);
  });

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

  app.post(api.profiles.toggleAvailability.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Check if acting as driver
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: "Only drivers can toggle availability" });
    }
    
    const updated = await storage.toggleAvailability(userId);
    res.json(updated);
  });

  // === Driver Documents ===
  app.patch(api.profiles.uploadDocuments.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Only drivers or users with pending driver application can upload documents
    const isDriverOrApplying = profile?.role === 'driver' || 
      profile?.activeRole === 'driver' || 
      profile?.driverApplicationDate;
    
    if (!profile || !isDriverOrApplying) {
      return res.status(403).json({ message: "Only drivers or driver applicants can upload documents" });
    }
    
    try {
      const input = api.profiles.uploadDocuments.input.parse(req.body);
      const updated = await storage.updateProfile(userId, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Driver Earnings ===
  app.get(api.profiles.earnings.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Check if acting as driver (full validation)
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    // Return empty earnings for non-drivers instead of error
    if (!profile || !isActingAsDriver) {
      return res.json({
        totalEarnings: 0,
        pendingEarnings: 0,
        withdrawnEarnings: 0,
        recentMoves: [],
      });
    }

    const completedMoves = await storage.getCompletedDriverMoves(profile.id);
    
    res.json({
      totalEarnings: profile.totalEarnings || 0,
      pendingEarnings: profile.pendingEarnings || 0,
      withdrawnEarnings: profile.withdrawnEarnings || 0,
      recentMoves: completedMoves.slice(0, 20),
    });
  });

  // === Role Switching ===
  app.post(api.profiles.switchRole.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const { activeRole } = req.body;
    
    // Validate they can switch to driver role
    if (activeRole === 'driver') {
      // Can switch to driver if: original role is driver, OR approved as driver
      const canSwitchToDriver = profile.role === 'driver' || 
        (profile.canBeDriver && profile.verificationStatus === 'approved');
      
      if (!canSwitchToDriver) {
        return res.status(403).json({ 
          message: "You must be an approved driver to switch to driver mode" 
        });
      }
    }

    const updated = await storage.updateProfile(userId, { activeRole });
    res.json(updated);
  });

  // === Apply as Driver ===
  app.post(api.profiles.applyAsDriver.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    // Already a driver or has pending application
    if (profile.role === 'driver') {
      return res.status(400).json({ message: "You are already registered as a driver" });
    }

    const { vehicleTypeId, licensePlate, driverLicenseUrl, vehicleRegistrationUrl, insuranceUrl, profilePhotoUrl } = req.body;

    if (!vehicleTypeId || !licensePlate) {
      return res.status(400).json({ message: "Vehicle type and license plate are required" });
    }

    // Update profile with driver application
    const updated = await storage.updateProfile(userId, {
      vehicleTypeId,
      licensePlate,
      driverLicenseUrl,
      vehicleRegistrationUrl,
      insuranceUrl,
      profilePhotoUrl,
      driverApplicationDate: new Date(),
      verificationStatus: 'pending',
      canBeDriver: false, // Will be set to true when approved
    });

    res.json(updated);
  });

  // === Moves ===

  app.get(api.moves.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile) return res.status(404).json({ message: "Complete your profile first" });

    // Determine effective role for fetching moves
    const isActingAsDriver = profile.role === 'driver' || 
      (profile.activeRole === 'driver' && profile.canBeDriver && profile.verificationStatus === 'approved');
    const effectiveRole = isActingAsDriver ? 'driver' : 'customer';
    
    const moves = await storage.getMovesByProfile(profile.id, effectiveRole as any);
    res.json(moves.map(stripBase64FromMove));
  });

  app.get(api.moves.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: "Move not found" });
    res.json(stripBase64FromMove(move));
  });

  app.post(api.moves.calculatePrice.path, async (req, res) => {
    try {
      const input = api.moves.calculatePrice.input.parse(req.body);
      const vehicleType = await storage.getVehicleType(input.vehicleTypeId);
      
      if (!vehicleType) {
        return res.status(404).json({ message: "Vehicle type not found" });
      }

      const distanceKm = input.distanceKm || 10; // Default 10km
      const base = vehicleType.basePrice;
      const distance = Math.round(distanceKm * vehicleType.pricePerKm);
      const helper = input.requiresHelper ? 2000 : 0; // $20 for helper

      res.json({
        price: base + distance + helper,
        breakdown: { base, distance, helper }
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.post(api.moves.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Check if acting as customer (not driver)
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || isActingAsDriver) {
      return res.status(403).json({ message: "Only customers can book moves. Switch to customer mode first." });
    }

    try {
      const input = api.moves.create.input.parse(req.body);
      
      // Calculate price if not provided
      let price = input.price;
      if (!price) {
        const vehicleType = await storage.getVehicleType(input.vehicleTypeId);
        if (vehicleType) {
          const distanceKm = input.distanceKm || 10;
          price = vehicleType.basePrice + Math.round(distanceKm * vehicleType.pricePerKm);
          if (input.requiresHelper) price += 2000;
        } else {
          price = 5000; // Default $50
        }
      }

      const moveData = {
        ...input,
        customerId: profile.id,
        price,
      };

      const move = await storage.createMove(moveData);
      res.status(201).json(stripBase64FromMove(move));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.post(api.moves.accept.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Check if acting as driver (either original role or approved dual-role)
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: "Only drivers can accept moves" });
    }

    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);

    if (!move) return res.status(404).json({ message: "Move not found" });
    if (move.status !== 'pending') return res.status(400).json({ message: "Move already taken" });

    const updated = await storage.updateMove(id, {
      driverId: profile.id,
      status: 'accepted',
      acceptedAt: new Date()
    });

    res.json(stripBase64FromMove(updated));
  });

  app.patch(api.moves.updateStatus.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    if (!profile) {
      return res.status(403).json({ message: "Profile not found" });
    }
    
    // Check if acting as driver
    const isActingAsDriver = profile.role === 'driver' || 
      (profile.activeRole === 'driver' && profile.canBeDriver && profile.verificationStatus === 'approved');
    
    try {
      const input = api.moves.updateStatus.input.parse(req.body);
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: "Move not found" });

      // Authorization check
      // Driver can only update their own jobs
      // Customer can only update their own moves (for cancellation)
      if (isActingAsDriver) {
        if (move.driverId !== profile.id) {
          return res.status(403).json({ message: "Not your job" });
        }
      } else {
        // Acting as customer
        if (move.customerId !== profile.id) {
          return res.status(403).json({ message: "Not your move" });
        }
        // Customers can only cancel their moves
        if (input.status !== 'cancelled') {
          return res.status(403).json({ message: "Customers can only cancel moves" });
        }
      }

      const updates: any = { status: input.status };
      if (input.status === 'completed') {
        updates.completedAt = new Date();
      }
      
      const updated = await storage.updateMove(id, updates);
      res.json(stripBase64FromMove(updated));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Driver Location Updates ===
  app.patch(api.moves.updateDriverLocation.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    // Check if acting as driver
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: "Only drivers can update location" });
    }

    try {
      const input = api.moves.updateDriverLocation.input.parse(req.body);
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: "Move not found" });
      if (move.driverId !== profile.id) {
        return res.status(403).json({ message: "Not your job" });
      }

      const updated = await storage.updateMove(id, {
        driverLat: input.lat,
        driverLng: input.lng,
        driverLocationUpdatedAt: new Date()
      });
      res.json({ ok: true, driverLat: updated.driverLat, driverLng: updated.driverLng });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Proof of Delivery ===
  app.patch(api.moves.submitProofOfDelivery.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    // Check if acting as driver
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: "Only drivers can submit proof of delivery" });
    }

    try {
      const input = api.moves.submitProofOfDelivery.input.parse(req.body);
      
      // Require photo and signature
      if (!input.proofPhotoUrl) {
        return res.status(400).json({ message: "Delivery photo is required" });
      }
      if (!input.signatureUrl) {
        return res.status(400).json({ message: "Customer signature is required" });
      }
      
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: "Move not found" });
      if (move.driverId !== profile.id) {
        return res.status(403).json({ message: "Not your job" });
      }

      const updated = await storage.updateMove(id, {
        proofPhotoUrl: input.proofPhotoUrl,
        signatureUrl: input.signatureUrl,
        deliveryNotes: input.deliveryNotes || move.deliveryNotes,
      });
      res.json(stripBase64FromMove(updated));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Cancel Move (within 5 minutes) ===
  app.post(api.moves.cancel.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    if (!profile) {
      return res.status(403).json({ message: "Profile required" });
    }

    const move = await storage.getMove(id);
    
    if (!move) return res.status(404).json({ message: "Move not found" });
    
    if (move.customerId !== profile.id) {
      return res.status(403).json({ message: "You can only cancel your own moves" });
    }

    if (move.status !== 'pending') {
      return res.status(400).json({ message: "Can only cancel pending moves" });
    }

    if (move.createdAt) {
      const createdAt = new Date(move.createdAt);
      const now = new Date();
      const diffMinutes = (now.getTime() - createdAt.getTime()) / (1000 * 60);
      
      if (diffMinutes > 5) {
        return res.status(400).json({ message: "Cancellation period has expired (5 minutes)" });
      }
    }

    const updated = await storage.updateMove(id, { status: 'cancelled' });
    res.json(stripBase64FromMove(updated));
  });

  // === Stats ===
  app.get(api.stats.dashboard.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ message: "Admin only" });
    }

    const stats = await storage.getDashboardStats();
    res.json(stats);
  });

  return httpServer;
}
