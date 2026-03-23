import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { isAdmin, isAdminMaster, isUltraAdmin } from "./admin";
import { calculatePrice } from "./pricing";
import { api } from "@shared/routes";
import { z } from "zod";
import { db } from "./db";
import { vehicleTypes, payments as paymentsTable, users, profiles, auditLogs, invitations } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import cors from "cors";
import jwt from "jsonwebtoken";
import { sendVerificationEmail, sendWelcomeEmail, sendQuoteRequestEmail, sendPasswordResetEmail, getEmailLanguage, sendDriverAccountCreatedEmail, sendDriverDocumentsSubmittedEmail, sendDriverApprovedEmail, sendDriverRejectedEmail, sendNewDriverNotificationToAdmin, sendOrderEditedNotificationToDriver } from "./email";
import { t } from "./i18n";
import * as paymentService from "./services/payment";

function getRequestLanguage(req: any): string {
  return req.headers?.["x-language"]?.split(",")[0]?.trim() || "";
}

const JWT_SECRET = process.env.SESSION_SECRET || 'maav-driver-app-secret';

function generateDriverToken(userId: string): string {
  return jwt.sign({ userId, type: 'driver' }, JWT_SECRET, { expiresIn: '30d' });
}

function verifyDriverToken(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: "Authentication required" });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; type: string };
    if (decoded.type !== 'driver') {
      return res.status(401).json({ message: "Invalid token type" });
    }
    req.driverUserId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

const uploadStorage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${randomUUID()}${ext}`);
  }
});

const upload = multer({ 
  storage: uploadStorage, 
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf' || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image, PDF, and video files are allowed'));
    }
  }
});

const VEHICLE_HIERARCHY: Record<string, number> = {
  motorcycle: 1,
  sedan: 2,
  minivan: 3,
  panelvan: 4,
  refrigerated_van: 5,
  freezer: 6,
  light_truck: 7,
  medium_truck: 8,
  heavy_truck: 9,
};

function getCompatibleVehicleTypes(driverVehicleType: string): string[] {
  const driverLevel = VEHICLE_HIERARCHY[driverVehicleType] || 1;
  return Object.entries(VEHICLE_HIERARCHY)
    .filter(([_, level]) => level <= driverLevel)
    .map(([type]) => type);
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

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
      { type: 'refrigerated_van' as const, name: 'Refrigerated Van', description: 'Temperature-controlled, perishable goods', maxWeight: 2000, maxVolume: '4m x 1.8m x 1.8m', basePrice: 8000, pricePerKm: 450, icon: 'truck' },
      { type: 'freezer' as const, name: 'Freezer', description: 'Temperature-controlled, frozen goods', maxWeight: 3000, maxVolume: '5m x 2m x 2.2m', basePrice: 10000, pricePerKm: 500, icon: 'truck' },
    ];
    
    for (const vt of vehicleData) {
      await db.insert(vehicleTypes).values(vt);
    }
    console.log('Seeded vehicle types');
  } else {
    const existingTypes = await storage.getVehicleTypes();
    const missingTypes: Array<{ type: string; name: string; description: string; maxWeight: number; maxVolume: string; basePrice: number; pricePerKm: number; icon: string }> = [];
    
    if (!existingTypes.some(v => v.type === 'refrigerated_van')) {
      missingTypes.push({ type: 'refrigerated_van', name: 'Refrigerated Van', description: 'Temperature-controlled, perishable goods', maxWeight: 2000, maxVolume: '4m x 1.8m x 1.8m', basePrice: 8000, pricePerKm: 450, icon: 'truck' });
    }
    if (!existingTypes.some(v => v.type === 'freezer')) {
      missingTypes.push({ type: 'freezer', name: 'Freezer', description: 'Temperature-controlled, frozen goods', maxWeight: 3000, maxVolume: '5m x 2m x 2.2m', basePrice: 10000, pricePerKm: 500, icon: 'truck' });
    }
    
    for (const vt of missingTypes) {
      await db.insert(vehicleTypes).values(vt as any);
      console.log(`Seeded missing vehicle type: ${vt.type}`);
    }
  }
}

async function seedCountriesAndPricing() {
  const existingCountries = await storage.getCountries();
  if (existingCountries.length === 0) {
    const brazil = await storage.createCountry({
      code: 'BR',
      name: 'Brazil',
      currency: 'BRL',
      timezone: 'America/Sao_Paulo',
      defaultLanguage: 'pt-BR',
      isEnabled: true,
      paymentProviders: ['stripe'],
    });
    
    const sp = await storage.createCity({
      countryId: brazil.id,
      name: 'São Paulo',
      state: 'SP',
      isEnabled: true,
    });

    await storage.createCity({
      countryId: brazil.id,
      name: 'Rio de Janeiro',
      state: 'RJ',
      isEnabled: true,
    });

    const allPricingRules = [
      { vehicleType: 'motorcycle' as const, baseFare: 800, perKm: 120, perMin: 15, minFare: 1500, helpersFeeEach: 0, extraStopFee: 500, stairsFeePerFloor: 0, waitingFeePer10min: 300 },
      { vehicleType: 'sedan' as const, baseFare: 1500, perKm: 200, perMin: 30, minFare: 2500, helpersFeeEach: 5000, extraStopFee: 800, stairsFeePerFloor: 300, waitingFeePer10min: 500 },
      { vehicleType: 'minivan' as const, baseFare: 2500, perKm: 280, perMin: 40, minFare: 4000, helpersFeeEach: 5000, extraStopFee: 1000, stairsFeePerFloor: 400, waitingFeePer10min: 600 },
      { vehicleType: 'panelvan' as const, baseFare: 3500, perKm: 350, perMin: 45, minFare: 6000, helpersFeeEach: 5500, extraStopFee: 1000, stairsFeePerFloor: 400, waitingFeePer10min: 700 },
      { vehicleType: 'light_truck' as const, baseFare: 5000, perKm: 400, perMin: 50, minFare: 8000, helpersFeeEach: 6000, extraStopFee: 1200, stairsFeePerFloor: 500, waitingFeePer10min: 800 },
      { vehicleType: 'medium_truck' as const, baseFare: 8000, perKm: 550, perMin: 60, minFare: 12000, helpersFeeEach: 7000, extraStopFee: 1500, stairsFeePerFloor: 600, waitingFeePer10min: 1000 },
      { vehicleType: 'heavy_truck' as const, baseFare: 15000, perKm: 800, perMin: 80, minFare: 20000, helpersFeeEach: 8000, extraStopFee: 2000, stairsFeePerFloor: 800, waitingFeePer10min: 1500 },
    ];

    for (const rule of allPricingRules) {
      await storage.createPricingRule({
        countryId: brazil.id,
        cityId: sp.id,
        ...rule,
        serviceType: 'moving',
        peakMultiplier: 1.3,
        nightMultiplier: 1.2,
        gracePeriodMinutes: 10,
        currency: 'BRL',
      });
    }

    console.log('Seeded Brazil + São Paulo + pricing rules');
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  const driverAppCors = cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Language'],
    credentials: false,
  });
  app.use('/api/drivers', driverAppCors);

  await setupAuth(app);
  registerAuthRoutes(app);
  registerObjectStorageRoutes(app);

  const express = await import('express');
  app.use('/uploads', express.default.static('uploads'));

  await seedVehicleTypes();
  await seedCountriesAndPricing();

  app.get('/api/config/google-maps', (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: 'Google Maps API key not configured' });
    }
    res.json({ apiKey });
  });

  app.post('/api/upload', isAuthenticated, upload.single('file'), (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ message: t("upload.noFile", req) });
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  });

  app.post('/api/upload-public', upload.single('file'), (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ message: t("upload.noFile", req) });
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  });

  app.post('/api/ocr/extract', isAuthenticated, upload.single('file'), async (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ message: t("upload.noFile", req) });
    }
    try {
      const TesseractModule = await import('tesseract.js');
      const Tesseract = TesseractModule.default || TesseractModule;
      const { data: { text } } = await Tesseract.recognize(req.file.path, 'eng+por');
      
      const extracted: Record<string, string> = {};
      
      const licensePatterns = [
        /(?:license|licen[çc]a|CNH|registro|habili?ta[çc][ãa]o)\s*[#:N°nº]?\s*([A-Z0-9]{5,15})/i,
        /\b(\d{9,11})\b/,
        /N[°º]?\s*(?:Registro|Reg\.?)\s*[:\s]*([A-Z0-9]+)/i,
      ];
      
      const platePatterns = [
        /\b([A-Z]{3}[-\s]?\d[A-Z0-9]\d{2})\b/i,
        /\b([A-Z]{3}[-\s]?\d{4})\b/i,
        /(?:placa|plate)\s*[:\s]*([A-Z0-9]{7})/i,
      ];
      
      const namePatterns = [
        /(?:nome|name|titular|driver|motorista)\s*[:\s]*([A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Ú][a-zà-ú]+){1,5})/i,
        /^([A-ZÀ-Ú][A-ZÀ-Ú\s]{5,40})$/m,
      ];
      
      for (const pattern of licensePatterns) {
        const match = text.match(pattern);
        if (match) { extracted.licenseNumber = match[1].trim(); break; }
      }
      
      for (const pattern of platePatterns) {
        const match = text.match(pattern);
        if (match) { extracted.plateNumber = match[1].replace(/\s/g, '').trim(); break; }
      }
      
      for (const pattern of namePatterns) {
        const match = text.match(pattern);
        if (match) { extracted.driverName = match[1].trim(); break; }
      }
      
      const fileUrl = `/uploads/${req.file.filename}`;
      res.json({ extracted, rawText: text, fileUrl });
    } catch (err) {
      console.error('OCR error:', err);
      res.status(500).json({ message: t("upload.processError", req) });
    }
  });

  // === Vehicle Types ===
  app.get(api.vehicleTypes.list.path, async (req, res) => {
    const types = await storage.getVehicleTypes();
    res.json(types);
  });

  // === Profiles ===
  app.get(api.profiles.me.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const activeRole = req.user.activeRole || req.session?.activeRole;
    let profile;
    if (activeRole) {
      profile = await storage.getProfileByRole(userId, activeRole);
    }
    if (!profile) {
      profile = await storage.getProfileByRole(userId, 'customer');
    }
    if (!profile) {
      profile = await storage.getProfile(userId);
    }
    if (!profile) {
      return res.status(404).json({ message: t("profile.notFound", req) });
    }
    res.json(profile);
  });

  app.post(api.profiles.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const userEmail = req.user.claims.email;
    try {
      const input = api.profiles.create.input.parse(req.body);
      
      const existing = await storage.getProfile(userId);
      if (existing) {
        return res.status(400).json({ message: t("profile.alreadyExists", req) });
      }

      // Check invitation for non-admin users
      if (userEmail) {
        const invitation = await storage.getInvitationByEmail(userEmail);
        if (!invitation) {
          return res.status(403).json({ message: t("profile.needsInvitation", req) });
        }
        if (invitation.status === 'pending') {
          await storage.updateInvitationStatus(invitation.id, 'accepted');
        }
      }

      const profileInput = { ...input, preferredLanguage: getRequestLanguage(req) || undefined, registeredFrom: 'web_app' as const };
      const profile = await storage.createProfile(userId, profileInput);
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.users.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = api.users.update.input.parse(req.body);
      const updated = await storage.updateUser(userId, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.users.deleteAccount.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteUser(userId);
      req.session.destroy((err: any) => {
        if (err) {
          console.error("Error destroying session after account deletion:", err);
        }
      });
      res.json({ message: "Account deleted successfully" });
    } catch (err: any) {
      console.error("Error deleting account:", err);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  app.patch(api.profiles.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = api.profiles.update.input.parse(req.body);
      const activeRole = req.session?.activeRole;
      let updated;
      if (activeRole) {
        updated = await storage.updateProfileByRole(userId, activeRole, input);
      }
      if (!updated) {
        updated = await storage.updateProfile(userId, input);
      }
      if (input.profilePhotoUrl) {
        await storage.syncProfilePhoto(userId, input.profilePhotoUrl);
      }
      res.json(updated);
    } catch (err) {
      console.error("Error updating profile:", err);
      res.status(500).json({ message: "Error updating profile" });
    }
  });

  app.patch("/api/profiles/language", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { preferredLanguage } = req.body;
    if (!preferredLanguage || typeof preferredLanguage !== 'string') {
      return res.status(400).json({ message: "Invalid language" });
    }
    const updated = await storage.updateProfile(userId, { preferredLanguage });
    res.json({ success: true, preferredLanguage: updated?.preferredLanguage });
  });

  app.post(api.profiles.toggleAvailability.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      
      const isActingAsDriver = profile?.role === 'driver' || 
        (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
      
      if (!profile || !isActingAsDriver) {
        return res.status(403).json({ message: t("driver.onlyDriversToggle", req) });
      }
      
      const updated = await storage.toggleAvailability(userId);
      res.json(updated);
    } catch (err) {
      console.error("Error toggling availability:", err);
      res.status(500).json({ message: "Error toggling availability" });
    }
  });

  app.patch(api.profiles.uploadDocuments.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    const isDriverOrApplying = profile?.role === 'driver' || 
      profile?.activeRole === 'driver' || 
      profile?.driverApplicationDate;
    
    if (!profile || !isDriverOrApplying) {
      return res.status(403).json({ message: t("driver.onlyDriversUpload", req) });
    }
    
    try {
      const input = api.profiles.uploadDocuments.input.parse(req.body);
      const activeRole = req.session?.activeRole;
      let updated;
      if (activeRole) {
        updated = await storage.updateProfileByRole(userId, activeRole, input);
      }
      if (!updated) {
        updated = await storage.updateProfile(userId, input);
      }
      if (input.profilePhotoUrl) {
        await storage.syncProfilePhoto(userId, input.profilePhotoUrl);
      }
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.profiles.earnings.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.json({
        totalEarnings: 0,
        pendingEarnings: 0,
        withdrawnEarnings: 0,
        completedMoves: [],
        commissionPercentage: 80,
      });
    }

    const completedMoves = await storage.getCompletedDriverMoves(profile.id);
    
    const commissionSetting = await storage.getSetting('driver_commission_percentage');
    const commissionPercentage = commissionSetting ? parseFloat(commissionSetting.value) : 80;
    
    res.json({
      totalEarnings: profile.totalEarnings || 0,
      pendingEarnings: profile.pendingEarnings || 0,
      withdrawnEarnings: profile.withdrawnEarnings || 0,
      completedMoves: completedMoves.slice(0, 20),
      commissionPercentage,
    });
  });

  app.get('/api/profiles/roles', isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const allProfiles = await storage.getProfilesByUserId(userId);
    const roles = allProfiles.map(p => ({
      role: p.role,
      profileId: p.id,
      verificationStatus: p.verificationStatus,
      adminLevel: p.adminLevel,
    }));
    res.json({ roles });
  });

  app.post(api.profiles.switchRole.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { activeRole } = req.body;
    
    const targetProfile = await storage.getProfileByRole(userId, activeRole);
    
    if (activeRole === 'admin') {
      if (targetProfile) {
        req.user.activeRole = 'admin';
        if (req.session) req.session.activeRole = 'admin';
        return res.json(targetProfile);
      }
      return res.status(403).json({ message: t("profile.notFound", req) });
    }
    
    if (activeRole === 'driver') {
      if (targetProfile) {
        req.user.activeRole = 'driver';
        if (req.session) req.session.activeRole = 'driver';
        return res.json(targetProfile);
      }
      const currentProfile = await storage.getProfile(userId);
      if (!currentProfile) {
        return res.status(404).json({ message: t("profile.notFound", req) });
      }
      const canSwitchToDriver = currentProfile.role === 'driver' || 
        (currentProfile.canBeDriver && currentProfile.verificationStatus === 'approved');
      if (!canSwitchToDriver) {
        return res.status(403).json({ 
          message: t("driver.mustBeApproved", req) 
        });
      }
      const updated = await storage.updateProfile(userId, { activeRole });
      req.user.activeRole = 'driver';
      if (req.session) req.session.activeRole = 'driver';
      res.json(updated);
    } else {
      if (targetProfile) {
        req.user.activeRole = 'customer';
        if (req.session) req.session.activeRole = 'customer';
        return res.json(targetProfile);
      }
      const currentProfile = await storage.getProfile(userId);
      if (!currentProfile) {
        return res.status(404).json({ message: t("profile.notFound", req) });
      }
      const updated = await storage.updateProfile(userId, { activeRole });
      req.user.activeRole = 'customer';
      if (req.session) req.session.activeRole = 'customer';
      res.json(updated);
    }
  });

  app.post(api.profiles.applyAsDriver.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    if (!profile) {
      return res.status(404).json({ message: t("profile.notFound", req) });
    }

    if (profile.role === 'driver') {
      return res.status(400).json({ message: t("driver.alreadyRegistered", req) });
    }

    const { 
      vehicleTypeId, licensePlate, driverLicenseUrl, vehicleRegistrationUrl, 
      insuranceUrl, profilePhotoUrl, vehicleModel, vehicleYear, vehicleColor,
      driverLicenseNumber, driverLicenseExpiry, emergencyContactName, emergencyContactPhone,
      phone, city, state, address, cpf, dateOfBirth, bio
    } = req.body;

    if (!vehicleTypeId || !licensePlate) {
      return res.status(400).json({ message: t("driver.vehicleRequired", req) });
    }

    const updateData: Record<string, any> = {
      vehicleTypeId,
      licensePlate,
      driverApplicationDate: new Date(),
      verificationStatus: 'pending',
      canBeDriver: false,
    };

    if (driverLicenseUrl) updateData.driverLicenseUrl = driverLicenseUrl;
    if (vehicleRegistrationUrl) updateData.vehicleRegistrationUrl = vehicleRegistrationUrl;
    if (insuranceUrl) updateData.insuranceUrl = insuranceUrl;
    if (profilePhotoUrl) updateData.profilePhotoUrl = profilePhotoUrl;
    if (vehicleModel) updateData.vehicleModel = vehicleModel;
    if (vehicleYear) updateData.vehicleYear = vehicleYear;
    if (vehicleColor) updateData.vehicleColor = vehicleColor;
    if (driverLicenseNumber) updateData.driverLicenseNumber = driverLicenseNumber;
    if (driverLicenseExpiry) updateData.driverLicenseExpiry = driverLicenseExpiry;
    if (emergencyContactName) updateData.emergencyContactName = emergencyContactName;
    if (emergencyContactPhone) updateData.emergencyContactPhone = emergencyContactPhone;
    if (phone) updateData.phone = phone;
    if (city) updateData.city = city;
    if (state) updateData.state = state;
    if (address) updateData.address = address;
    if (cpf) updateData.cpf = cpf;
    if (dateOfBirth) updateData.dateOfBirth = dateOfBirth;
    if (bio) updateData.bio = bio;

    const updated = await storage.updateProfile(userId, updateData);

    if (profilePhotoUrl) {
      await storage.syncProfilePhoto(userId, profilePhotoUrl);
    }

    res.json(updated);
  });

  const VEHICLE_HIERARCHY: Record<string, number> = {
    motorcycle: 1,
    sedan: 2,
    minivan: 3,
    panelvan: 4,
    refrigerated_van: 5,
    light_truck: 6,
    medium_truck: 7,
    heavy_truck: 8,
  };

  function getCompatibleVehicleTypes(driverVehicleType: string): string[] {
    const driverLevel = VEHICLE_HIERARCHY[driverVehicleType] || 1;
    return Object.entries(VEHICLE_HIERARCHY)
      .filter(([, level]) => level <= driverLevel)
      .map(([type]) => type);
  }

  function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // === Moves ===
  app.get(api.moves.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const activeRole = req.user.activeRole || req.session?.activeRole;
    
    let profile;
    if (activeRole) {
      profile = await storage.getProfileByRole(userId, activeRole);
    }
    if (!profile) {
      profile = await storage.getProfileByRole(userId, 'customer');
    }
    if (!profile) {
      profile = await storage.getProfileByRole(userId, 'driver');
    }
    if (!profile) {
      profile = await storage.getProfile(userId);
    }
    
    if (!profile) return res.status(404).json({ message: t("profile.completeFirst", req) });

    let effectiveRole: 'customer' | 'driver' | 'admin';
    if (activeRole === 'admin' && profile.role === 'admin') {
      effectiveRole = 'admin';
    } else if (profile.role === 'driver' || activeRole === 'driver') {
      effectiveRole = 'driver';
    } else {
      effectiveRole = 'customer';
    }
    
    const moves = await storage.getMovesByProfile(profile.id, effectiveRole);
    res.json(moves.map(stripBase64FromMove));
  });

  app.get('/api/moves/available', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const activeRole = req.user.activeRole || req.session?.activeRole;
      
      let profile = await storage.getProfileByRole(userId, 'driver');
      if (!profile && activeRole === 'driver') {
        profile = await storage.getProfile(userId);
      }
      
      if (!profile || profile.role !== 'driver') {
        return res.status(403).json({ message: t("driver.driverAccessOnly", req) });
      }

      if (profile.verificationStatus !== 'approved') {
        return res.json([]);
      }

      const allVehicleTypes = await storage.getVehicleTypes();
      const driverVehicle = allVehicleTypes.find(vt => vt.id === profile!.vehicleTypeId);
      const driverVehicleTypeName = driverVehicle?.type || 'motorcycle';
      
      const compatibleTypes = getCompatibleVehicleTypes(driverVehicleTypeName);
      const compatibleVehicleIds = allVehicleTypes
        .filter(vt => compatibleTypes.includes(vt.type))
        .map(vt => vt.id);

      const allPendingMoves = await storage.getMovesByProfile(profile.id, 'driver');
      const pendingMoves = allPendingMoves.filter(m => m.status === 'pending');

      const vehicleFilteredMoves = pendingMoves.filter(m => 
        compatibleVehicleIds.includes(m.vehicleTypeId)
      );

      const driverLat = req.query.lat ? parseFloat(req.query.lat) : null;
      const driverLng = req.query.lng ? parseFloat(req.query.lng) : null;

      const smallVehicles = ['motorcycle', 'sedan'];
      const isSmallVehicle = smallVehicles.includes(driverVehicleTypeName);

      const distSettingKey = isSmallVehicle ? 'max_job_distance_small_km' : 'max_job_distance_large_km';
      const distSetting = await storage.getSetting(distSettingKey);
      const fallbackSetting = await storage.getSetting('max_job_distance_km');
      const maxDistanceKm = distSetting ? parseFloat(distSetting.value) : (fallbackSetting ? parseFloat(fallbackSetting.value) : 100);

      let filteredMoves = vehicleFilteredMoves;
      if (driverLat !== null && driverLng !== null && !isNaN(driverLat) && !isNaN(driverLng)) {
        filteredMoves = vehicleFilteredMoves.filter(m => {
          if (!m.pickupLat || !m.pickupLng) return true;
          const distance = haversineDistance(driverLat, driverLng, m.pickupLat, m.pickupLng);
          return distance <= maxDistanceKm;
        });
      }

      res.json(filteredMoves.map(stripBase64FromMove));
    } catch (err) {
      console.error("Error fetching available jobs:", err);
      res.status(500).json({ message: "Error fetching available jobs" });
    }
  });

  app.get(api.moves.get.path, isAuthenticated, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: t("move.notFound", req) });
    res.json(stripBase64FromMove(move));
  });

  app.post(api.moves.calculatePrice.path, async (req, res) => {
    try {
      const input = api.moves.calculatePrice.input.parse(req.body);
      const vehicleType = await storage.getVehicleType(input.vehicleTypeId);
      
      if (!vehicleType) {
        return res.status(404).json({ message: t("vehicle.notFound", req) });
      }

      const rules = await storage.getPricingRules({ vehicleType: vehicleType.type });
      const rule = rules.find(r => r.isActive);

      if (rule) {
        const breakdown = calculatePrice(rule, {
          distanceKm: input.distanceKm || 10,
          durationMin: input.durationMin || 30,
          helpersCount: input.helpersCount ?? (input.requiresHelper ? 1 : 0),
          floorsCount: input.floorsCount || 0,
          extraStopsCount: input.extraStopsCount || 0,
          waitingMinutes: input.waitingMinutes || 0,
          scheduledTime: input.scheduledDate ? new Date(input.scheduledDate) : undefined,
        });
        res.json({
          price: breakdown.total,
          breakdown,
          currency: rule.currency,
        });
      } else {
        const distanceKm = input.distanceKm || 10;
        const base = vehicleType.basePrice;
        const distance = Math.round(distanceKm * vehicleType.pricePerKm);
        const hCount = input.helpersCount ?? (input.requiresHelper ? 1 : 0);
        const helperFeeEach = 10000;
        const helper = hCount * helperFeeEach;
        const fallbackCurrency = (req.query.currency as string) || (req.headers['x-currency'] as string) || 'BRL';
        res.json({
          price: base + distance + helper,
          breakdown: { baseFare: base, distanceCost: distance, helpersCost: helper, helpersCount: hCount, helperFeeEach, total: base + distance + helper },
          currency: fallbackCurrency,
        });
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get("/api/helper-pricing", async (req: any, res) => {
    try {
      const clientCurrency = req.headers['x-currency'] as string || '';
      const countryCode = (req.query.country as string || "BR").toUpperCase();
      const vehicleTypeId = req.query.vehicleTypeId ? parseInt(req.query.vehicleTypeId as string) : undefined;

      const countriesData = await storage.getCountries();
      const country = countriesData.find(c => c.code.toUpperCase() === countryCode);
      const currency = country?.currency || "BRL";

      let helperFeeEach = 0;

      if (country) {
        const filters: any = { countryId: country.id };
        if (vehicleTypeId) {
          const vt = await storage.getVehicleType(vehicleTypeId);
          if (vt) filters.vehicleType = vt.type;
        }
        const rules = await storage.getPricingRules(filters);
        const activeRules = rules.filter(r => r.isActive);

        if (activeRules.length > 0) {
          helperFeeEach = Math.max(...activeRules.map(r => r.helpersFeeEach || 0));
        }
      }

      if (helperFeeEach <= 0) {
        const settingKey = `helper_fee_default_${currency}`;
        const setting = await storage.getSetting(settingKey);
        if (setting && setting.value && !isNaN(Number(setting.value))) {
          helperFeeEach = Number(setting.value);
        } else {
          const globalSetting = await storage.getSetting('helper_fee_default');
          if (globalSetting && globalSetting.value && !isNaN(Number(globalSetting.value))) {
            helperFeeEach = Number(globalSetting.value);
          } else {
            const currencyDefaults: Record<string, number> = {
              BRL: 10000,
              USD: 10000,
              EUR: 10000,
              GBP: 10000,
              AED: 10000,
              SAR: 10000,
              QAR: 10000,
              KWD: 3000,
              BHD: 4000,
              OMR: 4000,
              MXN: 200000,
              ARS: 1000000,
              COP: 4000000,
              CLP: 8000000,
              PEN: 35000,
              VES: 500000,
            };
            helperFeeEach = currencyDefaults[currency] || 10000;
          }
        }
      }

      const responseCurrency = clientCurrency || currency;
      res.json({ helperFeeEach, currency: responseCurrency });
    } catch (err) {
      const fallbackCurrency = (req.headers['x-currency'] as string) || "BRL";
      res.json({ helperFeeEach: 10000, currency: fallbackCurrency });
    }
  });

  // Email/Password Registration
  app.post("/api/auth/register", async (req: any, res) => {
    try {
      const registerSchema = z.object({
        firstName: z.string().min(2, "Nome é obrigatório"),
        lastName: z.string().min(2, "Sobrenome é obrigatório"),
        email: z.string().email("Email inválido"),
        password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres")
          .regex(/[A-Z]/, "Senha deve conter pelo menos uma letra maiúscula")
          .regex(/[a-z]/, "Senha deve conter pelo menos uma letra minúscula")
          .regex(/[0-9]/, "Senha deve conter pelo menos um número")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Senha deve conter pelo menos um caractere especial"),
        phone: z.string().min(8, "Telefone é obrigatório"),
        whatsapp: z.string().optional(),
        countryCode: z.string().optional(),
        cpf: z.string().optional(),
      });
      const input = registerSchema.parse(req.body);

      const existingUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, input.email)
      });
      const existingByEmail = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, input.email)
      });

      if (existingByEmail) {
        if (existingByEmail.emailVerified) {
          const existingCustomerProfile = await storage.getProfileByRole(existingByEmail.id, 'customer');
          if (existingCustomerProfile) {
            return res.status(409).json({ message: t("auth.emailRegisteredCustomer", req) });
          }
          const existingDriverProfile = await storage.getProfileByRole(existingByEmail.id, 'driver');
          const existingAdminProfile = await storage.getProfileByRole(existingByEmail.id, 'admin');
          if (existingDriverProfile || existingAdminProfile) {
            if (!existingByEmail.passwordHash) {
              return res.status(400).json({ message: t("auth.invalidCredentials", req) });
            }
            const isValidPassword = await bcrypt.compare(input.password, existingByEmail.passwordHash);
            if (!isValidPassword) {
              return res.status(401).json({ message: t("auth.passwordMismatchDualRole", req) });
            }
            await storage.createProfile(existingByEmail.id, {
              role: 'customer',
              phone: input.phone,
              whatsapp: input.whatsapp || undefined,
              activeRole: 'customer',
              cpf: input.cpf || undefined,
              preferredLanguage: getRequestLanguage(req) || undefined,
              registeredFrom: 'customer_app',
            });
            return res.status(201).json({
              success: true,
              userId: existingByEmail.id,
              needsVerification: false,
              alreadyVerified: true,
              message: t("auth.customerCreatedFromDriver", req),
            });
          }
          return res.status(409).json({ message: t("auth.emailRegistered", req) });
        }

        const passwordHash = await bcrypt.hash(input.password, 10);
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        await db.update(users).set({
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          verificationCode,
          verificationCodeExpiresAt: expiresAt,
          updatedAt: new Date(),
        }).where(eq(users.id, existingByEmail.id));

        const profile = await storage.getProfile(existingByEmail.id);
        if (!profile) {
          await storage.createProfile(existingByEmail.id, {
            role: 'customer',
            phone: input.phone,
            whatsapp: input.whatsapp || undefined,
            activeRole: 'customer',
            cpf: input.cpf || undefined,
            preferredLanguage: getRequestLanguage(req) || undefined,
            registeredFrom: 'customer_app',
          });
        } else {
          await db.update(profiles).set({
            phone: input.phone,
            whatsapp: input.whatsapp || undefined,
            ...(input.cpf ? { cpf: input.cpf } : {}),
            preferredLanguage: getRequestLanguage(req) || undefined,
            registeredFrom: 'customer_app',
          }).where(eq(profiles.userId, existingByEmail.id));
        }

        sendVerificationEmail(input.email, input.firstName, verificationCode, getRequestLanguage(req), input.countryCode).catch(() => {});

        return res.status(201).json({
          success: true,
          userId: existingByEmail.id,
          needsVerification: true,
          ...(process.env.NODE_ENV !== 'production' && { verificationCode }),
          message: t("auth.accountUpdated", req),
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const [newUser] = await db.insert(users).values({
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        passwordHash,
        emailVerified: false,
        verificationCode,
        verificationCodeExpiresAt: expiresAt,
      }).returning();

      await storage.createProfile(newUser.id, {
        role: 'customer',
        phone: input.phone,
        whatsapp: input.whatsapp || undefined,
        activeRole: 'customer',
        cpf: input.cpf || undefined,
        preferredLanguage: getRequestLanguage(req) || undefined,
        registeredFrom: 'customer_app',
      });

      sendVerificationEmail(input.email, input.firstName, verificationCode, getRequestLanguage(req), input.countryCode).catch(() => {});

      res.status(201).json({
        success: true,
        userId: newUser.id,
        ...(process.env.NODE_ENV !== 'production' && { verificationCode }),
        message: t("auth.accountCreated", req),
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Registration error:", err);
      res.status(500).json({ message: t("auth.createError", req) });
    }
  });

  // Email Verification
  app.post("/api/auth/verify-email", async (req: any, res) => {
    try {
      const { email, code, countryCode } = z.object({
        email: z.string().email(),
        code: z.string().length(6),
        countryCode: z.string().optional(),
      }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });

      if (!user) return res.status(404).json({ message: t("auth.userNotFound", req) });

      if (user.emailVerified) {
        return res.status(400).json({ message: t("auth.emailAlreadyVerified", req) });
      }

      if (user.verificationCode !== code) {
        return res.status(400).json({ message: t("auth.invalidCode", req) });
      }

      if (user.verificationCodeExpiresAt && new Date() > user.verificationCodeExpiresAt) {
        return res.status(400).json({ message: t("auth.codeExpired", req) });
      }

      await db.update(users).set({
        emailVerified: true,
        verificationCode: null,
        verificationCodeExpiresAt: null,
        updatedAt: new Date(),
      }).where(eq(users.id, user.id));

      sendWelcomeEmail(email, user.firstName || "", getRequestLanguage(req), countryCode).catch(() => {});

      const driverProfile = await storage.getProfileByRole(user.id, 'driver');
      if (driverProfile) {
        sendDriverAccountCreatedEmail(email, user.firstName || "", getRequestLanguage(req), countryCode).catch(() => {});
      }

      const sessionUser = {
        claims: { sub: user.id },
        auth_type: 'password',
      };

      req.login(sessionUser, (loginErr: any) => {
        if (loginErr) {
          console.error("Auto-login error:", loginErr);
          return res.status(500).json({ message: t("auth.verifiedLoginError", req) });
        }
        res.json({
          success: true,
          message: t("auth.emailVerified", req),
          user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
        });
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Email verification error:", err);
      res.status(500).json({ message: t("auth.verificationError", req) });
    }
  });

  // Password Login
  app.post("/api/auth/login-password", async (req: any, res) => {
    try {
      const { email, password, loginType } = z.object({
        email: z.string().email(),
        password: z.string().min(1),
        loginType: z.enum(["customer", "driver"]).optional().default("customer"),
      }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });

      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: t("auth.invalidCredentials", req) });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: t("auth.invalidCredentials", req) });
      }

      if (!user.emailVerified) {
        return res.status(403).json({ message: t("auth.emailNotVerified", req) });
      }

      const allProfiles = await storage.getProfilesByUserId(user.id);
      const profileByRole = allProfiles.find(p => p.role === loginType);
      const anyProfile = allProfiles[0];

      if (!anyProfile) {
        return res.status(403).json({ message: t("auth.noProfile", req) });
      }

      const activeProfile = profileByRole || anyProfile;
      const activeRole = activeProfile.role;

      const sessionUser = {
        claims: { sub: user.id },
        auth_type: 'password',
        activeRole: activeRole,
      };

      req.login(sessionUser, (loginErr: any) => {
        if (loginErr) {
          console.error("Login error:", loginErr);
          return res.status(500).json({ message: t("auth.loginError", req) });
        }
        if (req.session) {
          req.session.activeRole = activeRole;
        }
        const availableRoles = allProfiles.map(p => p.role);
        res.json({
          success: true,
          role: activeRole,
          availableRoles,
          user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
        });
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Login error:", err);
      res.status(500).json({ message: t("auth.loginError", req) });
    }
  });

  // Driver Registration
  app.post("/api/auth/register-driver", async (req: any, res) => {
    try {
      const registerDriverSchema = z.object({
        firstName: z.string().min(2, "Nome é obrigatório"),
        lastName: z.string().min(2, "Sobrenome é obrigatório"),
        email: z.string().email("Email inválido"),
        password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres")
          .regex(/[A-Z]/, "Senha deve conter pelo menos uma letra maiúscula")
          .regex(/[a-z]/, "Senha deve conter pelo menos uma letra minúscula")
          .regex(/[0-9]/, "Senha deve conter pelo menos um número")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Senha deve conter pelo menos um caractere especial"),
        phone: z.string().optional(),
        whatsapp: z.string().optional(),
        cpf: z.string().optional(),
        vehicleTypeId: z.number().optional(),
        driverLicenseUrl: z.string().optional(),
        vehicleRegistrationUrl: z.string().optional(),
        profilePhotoUrl: z.string().optional(),
        countryCode: z.string().optional(),
      });
      const input = registerDriverSchema.parse(req.body);

      const existingByEmail = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, input.email)
      });

      if (existingByEmail) {
        if (existingByEmail.emailVerified) {
          const existingDriverProfile = await storage.getProfileByRole(existingByEmail.id, 'driver');
          if (existingDriverProfile) {
            return res.status(409).json({ message: t("auth.emailRegisteredDriver", req) });
          }
          const existingCustomerProfile = await storage.getProfileByRole(existingByEmail.id, 'customer');
          const existingAdminProfile = await storage.getProfileByRole(existingByEmail.id, 'admin');
          if (existingCustomerProfile || existingAdminProfile) {
            if (!existingByEmail.passwordHash) {
              return res.status(400).json({ message: t("auth.invalidCredentials", req) });
            }
            const isValidPassword = await bcrypt.compare(input.password, existingByEmail.passwordHash);
            if (!isValidPassword) {
              return res.status(401).json({ message: t("auth.passwordMismatchDualRole", req) });
            }
            await storage.createProfile(existingByEmail.id, {
              role: 'driver',
              phone: input.phone || undefined,
              whatsapp: input.whatsapp || undefined,
              activeRole: 'driver',
              cpf: input.cpf || undefined,
              vehicleTypeId: input.vehicleTypeId || null,
              driverLicenseUrl: input.driverLicenseUrl || null,
              vehicleRegistrationUrl: input.vehicleRegistrationUrl || null,
              profilePhotoUrl: input.profilePhotoUrl || null,
              verificationStatus: 'pending',
              onboardingCompleted: false,
              preferredLanguage: getRequestLanguage(req) || undefined,
              registeredFrom: 'driver_app',
            });
            return res.status(201).json({
              success: true,
              userId: existingByEmail.id,
              needsVerification: false,
              alreadyVerified: true,
              message: t("auth.driverCreatedFromCustomer", req),
            });
          }
          return res.status(409).json({ message: t("auth.emailRegistered", req) });
        }

        const passwordHash = await bcrypt.hash(input.password, 10);
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        await db.update(users).set({
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          verificationCode,
          verificationCodeExpiresAt: expiresAt,
          updatedAt: new Date(),
        }).where(eq(users.id, existingByEmail.id));

        const existingProfile = await storage.getProfile(existingByEmail.id);
        if (!existingProfile) {
          await storage.createProfile(existingByEmail.id, {
            role: 'driver',
            phone: input.phone || undefined,
            whatsapp: input.whatsapp || undefined,
            activeRole: 'driver',
            cpf: input.cpf || undefined,
            vehicleTypeId: input.vehicleTypeId || null,
            driverLicenseUrl: input.driverLicenseUrl || null,
            vehicleRegistrationUrl: input.vehicleRegistrationUrl || null,
            profilePhotoUrl: input.profilePhotoUrl || null,
            verificationStatus: 'pending',
            onboardingCompleted: false,
            preferredLanguage: getRequestLanguage(req) || undefined,
            registeredFrom: 'driver_app',
          });
        } else {
          await db.update(profiles).set({
            ...(input.phone ? { phone: input.phone } : {}),
            ...(input.whatsapp !== undefined ? { whatsapp: input.whatsapp } : {}),
            ...(input.cpf ? { cpf: input.cpf } : {}),
            vehicleTypeId: input.vehicleTypeId || null,
            driverLicenseUrl: input.driverLicenseUrl || null,
            vehicleRegistrationUrl: input.vehicleRegistrationUrl || null,
            profilePhotoUrl: input.profilePhotoUrl || null,
            onboardingCompleted: false,
            preferredLanguage: getRequestLanguage(req) || undefined,
            registeredFrom: 'driver_app',
          }).where(eq(profiles.userId, existingByEmail.id));
        }

        sendVerificationEmail(input.email, input.firstName, verificationCode, getRequestLanguage(req), input.countryCode).catch(() => {});

        return res.status(201).json({
          success: true,
          userId: existingByEmail.id,
          needsVerification: true,
          ...(process.env.NODE_ENV !== 'production' && { verificationCode }),
          message: t("auth.driverAccountUpdated", req),
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const [newUser] = await db.insert(users).values({
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        passwordHash,
        emailVerified: false,
        verificationCode,
        verificationCodeExpiresAt: expiresAt,
      }).returning();

      await storage.createProfile(newUser.id, {
        role: 'driver',
        phone: input.phone || undefined,
        whatsapp: input.whatsapp || undefined,
        activeRole: 'driver',
        cpf: input.cpf || undefined,
        vehicleTypeId: input.vehicleTypeId || null,
        driverLicenseUrl: input.driverLicenseUrl || null,
        vehicleRegistrationUrl: input.vehicleRegistrationUrl || null,
        profilePhotoUrl: input.profilePhotoUrl || null,
        verificationStatus: 'pending',
        onboardingCompleted: false,
        preferredLanguage: getRequestLanguage(req) || undefined,
        registeredFrom: 'driver_app',
      });

      sendVerificationEmail(input.email, input.firstName, verificationCode, getRequestLanguage(req), input.countryCode).catch(() => {});

      res.status(201).json({
        success: true,
        userId: newUser.id,
        ...(process.env.NODE_ENV !== 'production' && { verificationCode }),
        message: t("auth.driverAccountCreated", req),
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Driver registration error:", err);
      res.status(500).json({ message: t("auth.driverCreateError", req) });
    }
  });

  app.get("/api/driver/onboarding-status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const driverProfile = await storage.getProfileByRole(userId, 'driver');
      if (!driverProfile) {
        return res.json({ hasDriverProfile: false, onboardingCompleted: false, verificationStatus: null });
      }
      res.json({
        hasDriverProfile: true,
        onboardingCompleted: driverProfile.onboardingCompleted || false,
        verificationStatus: driverProfile.verificationStatus,
        verificationNotes: driverProfile.verificationNotes,
      });
    } catch (error) {
      console.error("Error fetching onboarding status:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/driver/complete-onboarding", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const driverProfile = await storage.getProfileByRole(userId, 'driver');
      if (!driverProfile) {
        return res.status(404).json({ message: "Driver profile not found. Please register as a driver first." });
      }

      const onboardingSchema = z.object({
        phone: z.string().min(8, "Phone is required"),
        whatsapp: z.string().optional(),
        cpf: z.string().optional(),
        dateOfBirth: z.string().optional(),
        streetAddress: z.string().min(1, "Address is required"),
        addressNumber: z.string().min(1, "Address number is required"),
        neighborhood: z.string().min(1, "Neighborhood is required"),
        city: z.string().min(1, "City is required"),
        state: z.string().min(1, "State is required"),
        zipCode: z.string().min(1, "Postal code is required"),
        countryCode: z.string().optional(),
        vehicleTypeId: z.number().min(1, "Vehicle type is required"),
        licensePlate: z.string().min(2, "License plate is required"),
        vehicleModel: z.string().min(1, "Vehicle model is required"),
        vehicleYear: z.string().min(4, "Vehicle year is required"),
        vehicleColor: z.string().min(1, "Vehicle color is required"),
        driverLicenseUrl: z.string().min(1, "Driver license is required"),
        vehicleRegistrationUrl: z.string().min(1, "Vehicle registration is required"),
        profilePhotoUrl: z.string().min(1, "Profile photo is required"),
        verificationVideoUrl: z.string().optional(),
        driverLicenseNumber: z.string().optional(),
        driverLicenseExpiry: z.string().optional(),
        emergencyContactName: z.string().optional(),
        emergencyContactPhone: z.string().optional(),
      });

      const input = onboardingSchema.parse(req.body);

      await storage.updateProfileById(driverProfile.id, {
        phone: input.phone,
        whatsapp: input.whatsapp || undefined,
        cpf: input.cpf || undefined,
        dateOfBirth: input.dateOfBirth || undefined,
        streetAddress: input.streetAddress,
        addressNumber: input.addressNumber,
        neighborhood: input.neighborhood,
        city: input.city,
        state: input.state,
        zipCode: input.zipCode,
        address: `${input.streetAddress}, ${input.addressNumber} - ${input.neighborhood}, ${input.city} - ${input.state}, ${input.zipCode}`,
        countryCode: input.countryCode || undefined,
        vehicleTypeId: input.vehicleTypeId,
        licensePlate: input.licensePlate,
        vehicleModel: input.vehicleModel,
        vehicleYear: input.vehicleYear,
        vehicleColor: input.vehicleColor,
        driverLicenseUrl: input.driverLicenseUrl,
        vehicleRegistrationUrl: input.vehicleRegistrationUrl,
        profilePhotoUrl: input.profilePhotoUrl,
        verificationVideoUrl: input.verificationVideoUrl || undefined,
        driverLicenseNumber: input.driverLicenseNumber || undefined,
        driverLicenseExpiry: input.driverLicenseExpiry || undefined,
        emergencyContactName: input.emergencyContactName || undefined,
        emergencyContactPhone: input.emergencyContactPhone || undefined,
        onboardingCompleted: true,
        verificationStatus: 'pending',
        driverApplicationDate: new Date(),
      });

      if (input.profilePhotoUrl) {
        await storage.syncProfilePhoto(userId, input.profilePhotoUrl);
      }

      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, userId)
      });

      if (user) {
        const lang = getRequestLanguage(req) || driverProfile.preferredLanguage || undefined;
        sendDriverDocumentsSubmittedEmail(user.email, user.firstName || 'Driver', lang, input.countryCode).catch(() => {});
        sendNewDriverNotificationToAdmin(`${user.firstName || ''} ${user.lastName || ''}`.trim(), user.email).catch(() => {});
      }

      res.json({ success: true, message: "Documents submitted successfully. Our team will review within 24-48 hours." });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Onboarding completion error:", err);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  app.post("/api/auth/admin-login", async (req: any, res) => {
    try {
      const { email, password } = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      }).parse(req.body);

      const normalizedEmail = email.toLowerCase().trim();
      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, normalizedEmail)
      });

      if (!user) {
        const userByOriginal = await db.query.users.findFirst({
          where: (u, { eq: eq2 }) => eq2(u.email, email)
        });
        if (!userByOriginal || !userByOriginal.passwordHash) {
          console.log("[admin-login] User not found for email:", email);
          return res.status(401).json({ message: t("auth.invalidCredentials", req) });
        }
        const isValid = await bcrypt.compare(password, userByOriginal.passwordHash);
        if (!isValid) {
          console.log("[admin-login] Invalid password for:", email);
          return res.status(401).json({ message: t("auth.invalidCredentials", req) });
        }
        const adminProfile = await storage.getProfileByRole(userByOriginal.id, 'admin');
        if (!adminProfile) {
          return res.status(403).json({ message: t("auth.accessDeniedNotAdmin", req) });
        }
        const sessionUser = { claims: { sub: userByOriginal.id }, auth_type: 'password' };
        req.login(sessionUser, (loginErr: any) => {
          if (loginErr) return res.status(500).json({ message: t("auth.loginError", req) });
          req.session.activeRole = 'admin';
          res.json({
            success: true,
            user: { id: userByOriginal.id, email: userByOriginal.email, firstName: userByOriginal.firstName, lastName: userByOriginal.lastName },
            adminLevel: adminProfile.adminLevel,
          });
        });
        return;
      }

      if (!user.passwordHash) {
        console.log("[admin-login] No password hash for:", email);
        return res.status(401).json({ message: t("auth.invalidCredentials", req) });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        console.log("[admin-login] Invalid password for:", email);
        return res.status(401).json({ message: t("auth.invalidCredentials", req) });
      }

      const adminProfile = await storage.getProfileByRole(user.id, 'admin');
      if (!adminProfile) {
        return res.status(403).json({ message: t("auth.accessDeniedNotAdmin", req) });
      }

      const sessionUser = {
        claims: { sub: user.id },
        auth_type: 'password',
      };

      req.login(sessionUser, (loginErr: any) => {
        if (loginErr) {
          return res.status(500).json({ message: t("auth.loginError", req) });
        }
        req.session.activeRole = 'admin';
        res.json({
          success: true,
          user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
          adminLevel: adminProfile.adminLevel,
        });
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("[admin-login] Error:", err);
      res.status(500).json({ message: t("auth.loginError", req) });
    }
  });

  // Simple session logout (for password-based users)
  app.post("/api/auth/logout", (req: any, res) => {
    req.logout(() => {
      req.session.destroy((err: any) => {
        if (err) {
          return res.status(500).json({ message: t("auth.logoutError", req) });
        }
        res.clearCookie("connect.sid");
        res.json({ success: true });
      });
    });
  });

  // Change password (authenticated)
  app.post("/api/auth/change-password", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { currentPassword, newPassword } = z.object({
        currentPassword: z.string().optional(),
        newPassword: z.string().min(8)
          .regex(/[A-Z]/, "Password must contain uppercase")
          .regex(/[a-z]/, "Password must contain lowercase")
          .regex(/[0-9]/, "Password must contain a number")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Password must contain a special character"),
      }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, userId)
      });

      if (!user) {
        return res.status(404).json({ message: t("auth.userNotFound", req) });
      }

      if (user.passwordHash) {
        if (!currentPassword) {
          return res.status(400).json({ message: t("auth.currentPasswordRequired", req) });
        }
        const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValid) {
          return res.status(401).json({ message: t("auth.currentPasswordInvalid", req) });
        }
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await db.update(users).set({ passwordHash: newHash, updatedAt: new Date() }).where(eq(users.id, userId));

      res.json({ success: true, message: t("auth.passwordChanged", req) });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("[change-password] Error:", err);
      res.status(500).json({ message: t("auth.passwordChangeError", req) });
    }
  });

  // Forgot password - send reset code
  app.post("/api/auth/forgot-password", async (req: any, res) => {
    try {
      const { email, countryCode } = z.object({
        email: z.string().email(),
        countryCode: z.string().optional(),
      }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.email, email.toLowerCase().trim())
      });

      if (!user || !user.passwordHash) {
        return res.json({ success: true, message: t("auth.resetCodeSent", req) });
      }

      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await db.update(users)
        .set({
          resetPasswordToken: resetCode,
          resetPasswordExpiresAt: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      sendPasswordResetEmail(
        email,
        user.firstName || "",
        resetCode,
        getRequestLanguage(req),
        countryCode,
      ).catch(() => {});

      res.json({ success: true, message: t("auth.resetCodeSent", req) });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("[forgot-password] Error:", err);
      res.status(500).json({ message: t("auth.resetError", req) });
    }
  });

  // Reset password with code
  app.post("/api/auth/reset-password", async (req: any, res) => {
    try {
      const { email, code, newPassword } = z.object({
        email: z.string().email(),
        code: z.string().length(6),
        newPassword: z.string().min(8, "Senha deve ter pelo menos 8 caracteres")
          .regex(/[A-Z]/, "Senha deve conter pelo menos uma letra maiúscula")
          .regex(/[a-z]/, "Senha deve conter pelo menos uma letra minúscula")
          .regex(/[0-9]/, "Senha deve conter pelo menos um número")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Senha deve conter pelo menos um caractere especial"),
      }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.email, email.toLowerCase().trim())
      });

      if (!user || !user.resetPasswordToken) {
        return res.status(400).json({ message: t("auth.resetInvalidCode", req) });
      }

      if (user.resetPasswordToken !== code) {
        return res.status(400).json({ message: t("auth.resetInvalidCode", req) });
      }

      if (user.resetPasswordExpiresAt && new Date() > user.resetPasswordExpiresAt) {
        return res.status(400).json({ message: t("auth.resetInvalidCode", req) });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);

      await db.update(users)
        .set({
          passwordHash,
          resetPasswordToken: null,
          resetPasswordExpiresAt: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      res.json({ success: true, message: t("auth.passwordResetSuccess", req) });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("[reset-password] Error:", err);
      res.status(500).json({ message: t("auth.resetError", req) });
    }
  });

  // Resend verification code
  app.post("/api/auth/resend-code", async (req: any, res) => {
    try {
      const { email, countryCode } = z.object({ email: z.string().email(), countryCode: z.string().optional() }).parse(req.body);

      const user = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });

      if (!user) return res.status(404).json({ message: t("auth.userNotFound", req) });
      if (user.emailVerified) return res.status(400).json({ message: t("auth.emailAlreadyVerified", req) });

      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await db.update(users).set({
        verificationCode,
        verificationCodeExpiresAt: expiresAt,
        updatedAt: new Date(),
      }).where(eq(users.id, user.id));

      sendVerificationEmail(email, user.firstName || "", verificationCode, getRequestLanguage(req), countryCode).catch(() => {});

      res.json({ success: true, ...(process.env.NODE_ENV !== 'production' && { verificationCode }), message: "Novo código enviado" });
    } catch (err) {
      console.error("Resend code error:", err);
      res.status(500).json({ message: t("auth.resendError", req) });
    }
  });

  // Guest Booking - Create account and booking in one transaction
  app.post("/api/moves/guest-booking", async (req: any, res) => {
    try {
      const guestSchema = z.object({
        firstName: z.string().min(2, "Nome é obrigatório"),
        lastName: z.string().min(2, "Sobrenome é obrigatório"),
        email: z.string().email("Email inválido"),
        phone: z.string().min(8, "Telefone é obrigatório"),
        whatsapp: z.string().nullish(),
        vehicleTypeId: z.number().min(1),
        pickupAddress: z.string().min(5),
        pickupDetails: z.string().nullish(),
        pickupLat: z.number().nullish(),
        pickupLng: z.number().nullish(),
        dropoffAddress: z.string().min(5),
        dropoffDetails: z.string().nullish(),
        dropoffLat: z.number().nullish(),
        dropoffLng: z.number().nullish(),
        pickupContactName: z.string().nullish(),
        pickupContactPhone: z.string().nullish(),
        pickupContactEmail: z.string().email().nullish().or(z.literal("")),
        receiverName: z.string().nullish(),
        receiverPhone: z.string().nullish(),
        receiverEmail: z.string().email().nullish().or(z.literal("")),
        scheduledDate: z.string().nullish(),
        isImmediate: z.boolean().default(true),
        description: z.string().nullish(),
        itemCount: z.number().min(1).default(1),
        requiresHelper: z.boolean().default(false),
        helpersCount: z.number().min(0).max(10).default(0),
        distanceKm: z.number().nullish(),
        price: z.number(),
      });

      const input = guestSchema.parse(req.body);

      // Check if user already exists
      const existingUser = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.email, input.email)
      });

      let userId: string;
      let profileId: number;

      if (existingUser) {
        // User exists, check for profile
        userId = existingUser.id;
        const existingProfile = await storage.getProfile(userId);
        
        if (existingProfile) {
          profileId = existingProfile.id;
        } else {
          // Create profile for existing user
          const newProfile = await storage.createProfile(userId, {
            role: 'customer',
            phone: input.phone,
            activeRole: 'customer',
            preferredLanguage: getRequestLanguage(req) || undefined,
            registeredFrom: 'web_app',
          });
          profileId = newProfile.id;
        }
      } else {
        // Create new user and profile
        const newUser = await db.insert(users).values({
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
        }).returning();

        userId = newUser[0].id;

        const newProfile = await storage.createProfile(userId, {
          role: 'customer',
          phone: input.phone,
          activeRole: 'customer',
          preferredLanguage: getRequestLanguage(req) || undefined,
          registeredFrom: 'web_app',
        });
        profileId = newProfile.id;
      }

      // Calculate price if not provided
      let finalPrice = input.price;
      if (!finalPrice) {
        const vehicleType = await storage.getVehicleType(input.vehicleTypeId);
        if (vehicleType) {
          const distanceKm = input.distanceKm || 10;
          finalPrice = vehicleType.basePrice + Math.round(distanceKm * vehicleType.pricePerKm);
          const hCount = input.helpersCount || (input.requiresHelper ? 1 : 0);
          if (hCount > 0) finalPrice += hCount * 2000;
        } else {
          finalPrice = 5000;
        }
      }

      const moveData = {
        vehicleTypeId: input.vehicleTypeId,
        pickupAddress: input.pickupAddress,
        pickupDetails: input.pickupDetails || null,
        pickupLat: input.pickupLat || null,
        pickupLng: input.pickupLng || null,
        dropoffAddress: input.dropoffAddress,
        dropoffDetails: input.dropoffDetails || null,
        dropoffLat: input.dropoffLat || null,
        dropoffLng: input.dropoffLng || null,
        pickupContactName: input.pickupContactName || null,
        pickupContactPhone: input.pickupContactPhone || null,
        pickupContactEmail: input.pickupContactEmail || null,
        receiverName: input.receiverName || null,
        receiverPhone: input.receiverPhone || null,
        receiverEmail: input.receiverEmail || null,
        scheduledDate: input.scheduledDate ? new Date(input.scheduledDate) : null,
        isImmediate: input.isImmediate,
        description: input.description || null,
        itemCount: input.itemCount,
        requiresHelper: input.requiresHelper,
        helpersCount: input.helpersCount || (input.requiresHelper ? 1 : 0),
        distanceKm: input.distanceKm || 10,
        customerId: profileId,
        price: finalPrice,
      };

      const move = await storage.createMove(moveData);

      // Log the guest booking for marketing
      await storage.createAuditLog({
        userId,
        action: 'guest_booking_created',
        entityType: 'move',
        entityId: move.id.toString(),
        details: {
          email: input.email,
          phone: input.phone,
          whatsapp: input.whatsapp,
          firstName: input.firstName,
          lastName: input.lastName,
        },
      });

      res.status(201).json({
        success: true,
        move: stripBase64FromMove(move),
        moveId: move.id,
        userId,
        trackingCode: `MOVE-${move.id}`,
        message: "Reserva criada com sucesso!",
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Guest booking error:", err);
      throw err;
    }
  });

  // Get available payment methods based on country
  app.get("/api/payment-methods/:countryCode", async (req: any, res) => {
    try {
      const { countryCode } = req.params;
      const methods = paymentService.getAvailableMethodsForCountry(countryCode.toUpperCase());
      const stripeKey = paymentService.getStripePublishableKey();
      res.json({ methods, stripePublishableKey: stripeKey });
    } catch (err) {
      console.error("Get payment methods error:", err);
      res.status(500).json({ message: "Failed to get payment methods" });
    }
  });

  // Authenticated Payment - Create payment for logged-in users
  app.post("/api/moves/:id/pay", isAuthenticated, async (req: any, res) => {
    try {

      const moveId = parseInt(req.params.id);
      const { method, countryCode } = z.object({
        method: z.enum(["pix", "card", "boleto", "apple_pay", "google_pay", "bank_transfer", "wire_transfer", "demo"]),
        countryCode: z.string().default("BR"),
      }).parse(req.body);

      const move = await storage.getMove(moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });

      const userId = req.user.claims.sub;
      let profile = await storage.getProfileByRole(userId, "customer");
      if (!profile || profile.id !== move.customerId) {
        profile = await storage.getProfile(userId);
      }
      if (!profile || profile.id !== move.customerId) {
        return res.status(403).json({ message: t("move.unauthorized", req) });
      }

      if (move.paymentStatus === 'completed') {
        return res.status(400).json({ message: t("payment.alreadyPaid", req) });
      }

      const existingPayments = await storage.getPaymentsByMove(moveId);
      const pendingPayment = existingPayments.find(p => p.status === 'pending' || p.status === 'processing');
      if (pendingPayment) {
        await storage.updatePayment(pendingPayment.id, { status: 'failed' });
      }

      const externalId = `MV${moveId}-${Date.now()}`;
      const currency = move.currency || 'BRL';
      const description = `MAAV - Pedido ${move.orderNumber || moveId}`;

      if (method === 'demo') {
        const payment = await storage.createPayment({
          moveId, provider: 'demo' as any, providerReference: `demo-${externalId}`,
          status: 'completed', method: 'demo' as any,
          amount: move.price, currency,
          metadata: { demoPayment: true } as Record<string, any>,
        });
        await storage.updateMove(moveId, { paymentStatus: 'completed', paymentMethod: 'demo' });
        return res.json({ payment, demoConfirmed: true });
      }

      if (method === 'pix') {
        const result = await paymentService.processPixPayment({
          amount: move.price, currency, externalId, description,
          payerName: req.user.firstName || undefined,
          countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'pix', amount: move.price, currency,
          metadata: { pixCode: result.pixCode, qrCodeBase64: result.qrCodeBase64 } as Record<string, any>,
        });
        return res.json({ payment, pixCode: result.pixCode, qrCodeBase64: result.qrCodeBase64, provider: result.provider });
      }

      if (method === 'boleto') {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 3);
        const dueDateStr = dueDate.toISOString().split('T')[0];
        const result = await paymentService.processBoletoPayment({
          amount: move.price, currency, externalId, description,
          dueDate: dueDateStr,
          payerName: req.user.firstName || "Cliente",
          payerCpf: "",
          countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'boleto', amount: move.price, currency,
          metadata: {
            boletoBarcode: result.boletoBarcode,
            boletoDigitableLine: result.boletoDigitableLine,
            boletoPdfRef: result.boletoPdfRef, dueDate: dueDateStr,
          } as Record<string, any>,
        });
        return res.json({
          payment, boletoBarcode: result.boletoBarcode,
          boletoDigitableLine: result.boletoDigitableLine,
          boletoPdfRef: result.boletoPdfRef, dueDate: dueDateStr,
          provider: result.provider,
        });
      }

      if (method === 'card') {
        const result = await paymentService.processCardPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'card', amount: move.price, currency,
          metadata: {} as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'apple_pay') {
        const result = await paymentService.processApplePayPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'apple_pay', amount: move.price, currency,
          metadata: {} as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'google_pay') {
        const result = await paymentService.processGooglePayPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'google_pay', amount: move.price, currency,
          metadata: {} as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'bank_transfer') {
        const result = await paymentService.processBankTransferPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'bank_transfer', amount: move.price, currency,
          metadata: {} as Record<string, any>,
        });
        return res.json({ payment, provider: result.provider });
      }

      if (method === 'wire_transfer') {
        const result = await paymentService.processWireTransferPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'wire_transfer', amount: move.price, currency,
          metadata: {} as Record<string, any>,
        });
        return res.json({ payment, provider: result.provider });
      }

      res.status(400).json({ message: "Invalid payment method" });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Payment error:", err);
      res.status(500).json({ message: t("payment.processingFailed", req) });
    }
  });

  // Authenticated Payment Confirm
  app.post("/api/payments/:id/confirm", isAuthenticated, async (req: any, res) => {
    try {

      const paymentId = parseInt(req.params.id);
      const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
      if (!payment) return res.status(404).json({ message: t("payment.notFound", req) });

      const move = await storage.getMove(payment.moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });

      const userId = req.user.claims.sub;
      let profile = await storage.getProfileByRole(userId, "customer");
      if (!profile || profile.id !== move.customerId) {
        profile = await storage.getProfile(userId);
      }
      if (!profile || profile.id !== move.customerId) {
        return res.status(403).json({ message: t("move.unauthorized", req) });
      }

      if (payment.status === 'completed') {
        return res.json({ payment, alreadyCompleted: true });
      }

      const updatedPayment = await storage.updatePayment(paymentId, { status: 'completed' });
      await storage.updateMove(payment.moveId, {
        paymentStatus: 'completed',
        paymentMethod: payment.method,
      });

      return res.json({ payment: updatedPayment, confirmed: true });
    } catch (err: any) {
      console.error("Payment confirm error:", err);
      res.status(500).json({ message: t("payment.processingFailed", req) });
    }
  });

  // Guest Payment - Create payment without auth (verified via customer email)
  app.post("/api/moves/:id/guest-pay", async (req: any, res) => {
    try {
      const moveId = parseInt(req.params.id);
      const { method, email, payerCpf, payerName, countryCode } = z.object({
        method: z.enum(["pix", "card", "boleto", "apple_pay", "google_pay", "bank_transfer", "wire_transfer"]),
        email: z.string().email(),
        payerCpf: z.string().optional(),
        payerName: z.string().optional(),
        countryCode: z.string().default("BR"),
      }).parse(req.body);

      const move = await storage.getMove(moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });

      const profile = await storage.getProfileById(move.customerId);
      if (!profile) return res.status(403).json({ message: t("move.unauthorized", req) });
      const customerUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, profile.userId)
      });
      if (!customerUser || customerUser.email !== email) {
        return res.status(403).json({ message: t("payment.emailMismatch", req) });
      }

      if (move.paymentStatus === 'completed') {
        return res.status(400).json({ message: t("payment.alreadyPaid", req) });
      }

      const existingPayments = await storage.getPaymentsByMove(moveId);
      const pendingPayment = existingPayments.find(p => p.status === 'pending' || p.status === 'processing');
      if (pendingPayment) {
        await storage.updatePayment(pendingPayment.id, { status: 'failed' });
      }

      const externalId = `MV${moveId}-${Date.now()}`;
      const currency = move.currency || 'BRL';
      const description = `MAAV - Pedido ${move.orderNumber || moveId}`;

      if (method === 'pix') {
        const result = await paymentService.processPixPayment({
          amount: move.price, currency, externalId, description,
          payerName: payerName || customerUser.firstName || undefined,
          payerCpf, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'pix', amount: move.price, currency,
          metadata: { guestEmail: email, pixCode: result.pixCode, qrCodeBase64: result.qrCodeBase64 } as Record<string, any>,
        });
        return res.json({ payment, pixCode: result.pixCode, qrCodeBase64: result.qrCodeBase64, provider: result.provider });
      }

      if (method === 'boleto') {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 3);
        const dueDateStr = dueDate.toISOString().split('T')[0];

        const result = await paymentService.processBoletoPayment({
          amount: move.price, currency, externalId, description,
          dueDate: dueDateStr,
          payerName: payerName || customerUser.firstName || "Cliente",
          payerCpf: payerCpf || "",
          countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'boleto', amount: move.price, currency,
          metadata: {
            guestEmail: email, boletoBarcode: result.boletoBarcode,
            boletoDigitableLine: result.boletoDigitableLine,
            boletoPdfRef: result.boletoPdfRef, dueDate: dueDateStr,
          } as Record<string, any>,
        });
        return res.json({
          payment, boletoBarcode: result.boletoBarcode,
          boletoDigitableLine: result.boletoDigitableLine,
          boletoPdfRef: result.boletoPdfRef, dueDate: dueDateStr,
          provider: result.provider,
        });
      }

      if (method === 'card') {
        const result = await paymentService.processCardPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'card', amount: move.price, currency,
          metadata: { guestEmail: email } as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'apple_pay') {
        const result = await paymentService.processApplePayPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'apple_pay', amount: move.price, currency,
          metadata: { guestEmail: email } as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'google_pay') {
        const result = await paymentService.processGooglePayPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'google_pay', amount: move.price, currency,
          metadata: { guestEmail: email } as Record<string, any>,
        });
        return res.json({
          payment, clientSecret: result.clientSecret,
          stripePublishableKey: paymentService.getStripePublishableKey(),
          provider: result.provider,
        });
      }

      if (method === 'bank_transfer') {
        const result = await paymentService.processBankTransferPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'bank_transfer', amount: move.price, currency,
          metadata: { guestEmail: email } as Record<string, any>,
        });
        return res.json({ payment, provider: result.provider });
      }

      if (method === 'wire_transfer') {
        const result = await paymentService.processWireTransferPayment({
          amount: move.price, currency, externalId, description, countryCode,
        });
        const payment = await storage.createPayment({
          moveId, provider: result.provider, providerReference: result.providerReference,
          status: 'processing', method: 'wire_transfer', amount: move.price, currency,
          metadata: { guestEmail: email } as Record<string, any>,
        });
        return res.json({ payment, provider: result.provider });
      }

      res.status(400).json({ message: "Invalid payment method" });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Guest payment error:", err);
      res.status(500).json({ message: t("payment.processingFailed", req) });
    }
  });

  // Guest Payment Confirm - Confirm payment (verified via customer email)
  app.post("/api/payments/:id/guest-confirm", async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.id);
      const { email } = z.object({ email: z.string().email() }).parse(req.body);

      const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
      if (!payment) return res.status(404).json({ message: t("payment.notFound", req) });

      const move = await storage.getMove(payment.moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });

      const profile = await storage.getProfileById(move.customerId);
      if (!profile) return res.status(403).json({ message: t("move.unauthorized", req) });
      const customerUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, profile.userId)
      });
      if (!customerUser || customerUser.email !== email) {
        return res.status(403).json({ message: t("payment.emailMismatch", req) });
      }

      if (payment.status === 'completed') return res.status(400).json({ message: t("payment.alreadyConfirmed", req) });
      if (payment.status !== 'processing') return res.status(400).json({ message: t("payment.cannotConfirm", req) });

      if (payment.provider !== 'demo') {
        const statusCheck = await paymentService.checkPaymentStatus(
          payment.provider as any, payment.providerReference || "", payment.method || ""
        );
        if (!statusCheck.paid) {
          return res.status(400).json({ message: t("payment.notYetPaid", req) });
        }
      }

      const updated = await storage.updatePayment(paymentId, { status: 'completed' });
      await storage.updateMove(payment.moveId, {
        paymentStatus: 'completed',
        paymentMethod: payment.method
      });

      res.json({ payment: updated });
    } catch (err) {
      console.error("Guest payment confirmation error:", err);
      res.status(500).json({ message: t("payment.confirmFailed", req) });
    }
  });

  // Webhook - Banco Inter payment notifications
  app.post("/api/webhooks/banco-inter", async (req: any, res) => {
    try {
      if (process.env.BANCO_INTER_WEBHOOK_SECRET) {
        const providedSecret = req.headers["x-webhook-secret"] || req.query.secret;
        if (providedSecret !== process.env.BANCO_INTER_WEBHOOK_SECRET) {
          console.warn("Banco Inter webhook: invalid secret");
          return res.status(401).json({ message: "Unauthorized" });
        }
      }

      const { tipo, cobranca } = req.body;
      if (!cobranca?.nossoNumero) {
        return res.status(200).json({ received: true });
      }

      const reference = cobranca.nossoNumero;
      const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.providerReference, reference));
      if (!payment) return res.status(200).json({ received: true });

      if (tipo === "PAGAMENTO" || cobranca.situacao === "RECEBIDO" || cobranca.situacao === "PAGO") {
        await storage.updatePayment(payment.id, { status: 'completed' });
        await storage.updateMove(payment.moveId, {
          paymentStatus: 'completed',
          paymentMethod: payment.method,
        });
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error("Banco Inter webhook error:", err);
      res.status(200).json({ received: true });
    }
  });

  // Webhook - Stripe payment notifications
  app.post("/api/webhooks/stripe", express.default.raw({ type: "application/json" }), async (req: any, res) => {
    try {
      const sig = req.headers["stripe-signature"];
      if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
        return res.status(400).json({ message: "Missing signature" });
      }

      const { stripeService: stripeSvc } = await import("./services/stripe");
      const event = stripeSvc.constructWebhookEvent(req.body, sig);

      if (event.type === "payment_intent.succeeded") {
        const paymentIntent = event.data.object as any;
        const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.providerReference, paymentIntent.id));
        if (payment) {
          await storage.updatePayment(payment.id, { status: 'completed' });
          await storage.updateMove(payment.moveId, {
            paymentStatus: 'completed',
            paymentMethod: payment.method,
          });
        }
      }

      res.status(200).json({ received: true });
    } catch (err: any) {
      console.error("Stripe webhook error:", err);
      res.status(400).json({ message: err.message });
    }
  });

  app.post(api.moves.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const activeRole = req.user.activeRole || req.session?.activeRole;
    
    let profile;
    if (activeRole) {
      profile = await storage.getProfileByRole(userId, activeRole);
    }
    if (!profile) {
      profile = await storage.getProfileByRole(userId, 'customer');
    }
    if (!profile) {
      profile = await storage.getProfile(userId);
    }
    
    const isActingAsDriver = profile?.role === 'driver' && activeRole === 'driver';
    
    if (!profile || isActingAsDriver) {
      return res.status(403).json({ message: t("booking.onlyCustomers", req) });
    }

    try {
      const body = { ...req.body };
      if (typeof body.scheduledDate === "string" && body.scheduledDate) {
        body.scheduledDate = new Date(body.scheduledDate);
      }
      if (body.scheduledDate === null || body.scheduledDate === "") {
        body.scheduledDate = undefined;
      }
      const input = api.moves.create.input.parse(body);
      
      let price = input.price;
      if (!price) {
        const vehicleType = await storage.getVehicleType(input.vehicleTypeId);
        if (vehicleType) {
          const distanceKm = input.distanceKm || 10;
          price = vehicleType.basePrice + Math.round(distanceKm * vehicleType.pricePerKm);
          const hCount = input.helpersCount || (input.requiresHelper ? 1 : 0);
          if (hCount > 0) price += hCount * 2000;
        } else {
          price = 5000;
        }
      }

      const moveData = {
        ...input,
        helpersCount: input.helpersCount || (input.requiresHelper ? 1 : 0),
        customerId: profile.id,
        price,
      };

      const move = await storage.createMove(moveData);
      res.status(201).json(stripBase64FromMove(move));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Move creation error:", err);
      return res.status(500).json({ message: t("common.error", req) });
    }
  });

  app.post(api.moves.accept.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    const isActingAsDriver = (profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver)) && 
      profile?.verificationStatus === 'approved';
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: t("driver.onlyDriversAccept", req) });
    }

    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);

    if (!move) return res.status(404).json({ message: t("move.notFound", req) });
    if (move.status !== 'pending') return res.status(400).json({ message: t("move.alreadyTaken", req) });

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
      return res.status(403).json({ message: t("profile.notFound", req) });
    }
    
    const isActingAsDriver = (profile.role === 'driver' || 
      (profile.activeRole === 'driver' && profile.canBeDriver)) && 
      profile.verificationStatus === 'approved';
    
    try {
      const input = api.moves.updateStatus.input.parse(req.body);
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });

      if (isActingAsDriver) {
        if (move.driverId !== profile.id) {
          return res.status(403).json({ message: t("move.notYourJob", req) });
        }
      } else {
        if (move.customerId !== profile.id) {
          return res.status(403).json({ message: t("move.notYourMove", req) });
        }
        if (input.status !== 'cancelled') {
          return res.status(403).json({ message: t("move.customersCanOnlyCancel", req) });
        }
      }

      const updates: any = { status: input.status };
      if (input.status === 'completed') {
        updates.completedAt = new Date();
      }
      if (input.status === 'in_progress') {
        updates.inTransitAt = new Date();
      }
      if (input.status === 'cancelled') {
        updates.cancelledAt = new Date();
      }
      
      const updated = await storage.updateMove(id, updates);

      if (input.status === 'completed' && move.driverId) {
        try {
          const commissionSetting = await storage.getSetting('driver_commission_percentage');
          const commissionPercent = commissionSetting ? parseFloat(commissionSetting.value) : 80;
          const driverEarning = Math.round((move.price || 0) * (commissionPercent / 100));
          
          const driverProfile = await storage.getProfileById(move.driverId);
          if (driverProfile) {
            await storage.updateProfile(driverProfile.userId, {
              totalEarnings: (driverProfile.totalEarnings || 0) + driverEarning,
              pendingEarnings: (driverProfile.pendingEarnings || 0) + driverEarning,
              totalMoves: (driverProfile.totalMoves || 0) + 1,
            } as any);
          }
        } catch (earningsErr) {
          console.error("Error calculating driver earnings:", earningsErr);
        }
      }

      res.json(stripBase64FromMove(updated));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.moves.updateDriverLocation.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: t("driver.onlyDriversUpdateLocation", req) });
    }

    try {
      const input = api.moves.updateDriverLocation.input.parse(req.body);
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });
      if (move.driverId !== profile.id) {
        return res.status(403).json({ message: t("move.notYourJob", req) });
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

  app.patch(api.moves.submitProofOfDelivery.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const id = parseInt(req.params.id);
    
    const isActingAsDriver = profile?.role === 'driver' || 
      (profile?.activeRole === 'driver' && profile?.canBeDriver && profile?.verificationStatus === 'approved');
    
    if (!profile || !isActingAsDriver) {
      return res.status(403).json({ message: t("driver.onlyDriversProofDelivery", req) });
    }

    try {
      const input = api.moves.submitProofOfDelivery.input.parse(req.body);
      
      if (!input.proofPhotoUrl) {
        return res.status(400).json({ message: t("delivery.photoRequired", req) });
      }
      if (!input.signatureUrl) {
        return res.status(400).json({ message: t("delivery.signatureRequired", req) });
      }
      
      const move = await storage.getMove(id);
      
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });
      if (move.driverId !== profile.id) {
        return res.status(403).json({ message: t("move.notYourJob", req) });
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

  app.post(api.moves.cancel.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const allProfiles = await storage.getProfilesByUserId(userId);
    const id = parseInt(req.params.id);
    
    if (!allProfiles || allProfiles.length === 0) {
      return res.status(403).json({ message: "Profile required" });
    }

    const move = await storage.getMove(id);
    
    if (!move) return res.status(404).json({ message: t("move.notFound", req) });
    
    const isOwner = allProfiles.some(p => p.id === move.customerId);
    if (!isOwner) {
      return res.status(403).json({ message: "You can only cancel your own moves" });
    }

    if (!['pending', 'accepted'].includes(move.status)) {
      return res.status(400).json({ message: "Can only cancel pending or accepted moves" });
    }

    let cancellationFee = 0;
    let refundAmount = move.price || 0;
    let feeApplied = false;

    const cancelFeeSetting = await storage.getSetting('cancellation_fee_percentage');
    const cancelFeePercent = cancelFeeSetting ? parseFloat(cancelFeeSetting.value) : 5;

    const cancelWindowSetting = await storage.getSetting('cancellation_window_minutes');
    const cancelWindowMinutes = cancelWindowSetting ? parseInt(cancelWindowSetting.value, 10) : 30;

    if (move.createdAt) {
      const createdAt = new Date(move.createdAt);
      const now = new Date();
      const diffMinutes = (now.getTime() - createdAt.getTime()) / (1000 * 60);
      
      if (diffMinutes > cancelWindowMinutes) {
        cancellationFee = Math.round((move.price || 0) * (cancelFeePercent / 100));
        refundAmount = (move.price || 0) - cancellationFee;
        feeApplied = true;
      }
    }

    const updated = await storage.updateMove(id, { 
      status: 'cancelled', 
      cancelledAt: new Date(),
      cancellationReason: feeApplied ? `${cancelFeePercent}% cancellation fee: ${cancellationFee}` : 'Cancelled by customer (free)'
    });
    res.json({ 
      ...stripBase64FromMove(updated), 
      cancellationFee,
      refundAmount,
      feeApplied 
    });
  });

  app.patch("/api/moves/:id/edit", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const allProfiles = await storage.getProfilesByUserId(userId);
    const id = parseInt(req.params.id);

    if (!allProfiles || allProfiles.length === 0) {
      return res.status(403).json({ message: "Profile required" });
    }

    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: t("move.notFound", req) });

    const isOwner = allProfiles.some(p => p.id === move.customerId);
    if (!isOwner) {
      return res.status(403).json({ message: "You can only edit your own orders" });
    }

    if (!['pending', 'accepted'].includes(move.status)) {
      return res.status(400).json({ message: "Can only edit active orders" });
    }

    if (move.createdAt) {
      const diffMinutes = (Date.now() - new Date(move.createdAt).getTime()) / (1000 * 60);
      if (diffMinutes > 30) {
        return res.status(400).json({ message: "edit_window_expired" });
      }
    }

    try {
      const editSchema = z.object({
        description: z.string().optional(),
        itemCount: z.number().min(1).optional(),
        requiresHelper: z.boolean().optional(),
        helpersCount: z.number().min(0).optional(),
        receiverName: z.string().optional().nullable(),
        receiverPhone: z.string().optional().nullable(),
        receiverEmail: z.string().optional().nullable(),
        pickupContactName: z.string().optional().nullable(),
        pickupContactPhone: z.string().optional().nullable(),
        pickupContactEmail: z.string().optional().nullable(),
        pickupDetails: z.string().optional().nullable(),
        dropoffDetails: z.string().optional().nullable(),
        scheduledDate: z.string().optional().nullable(),
        isImmediate: z.boolean().optional(),
        deliveryNotes: z.string().optional().nullable(),
      });

      const input = editSchema.parse(req.body);
      const updates: any = {};

      if (input.description !== undefined) updates.description = input.description;
      if (input.itemCount !== undefined) updates.itemCount = input.itemCount;
      if (input.requiresHelper !== undefined) updates.requiresHelper = input.requiresHelper;
      if (input.helpersCount !== undefined) updates.helpersCount = input.helpersCount;
      if (input.receiverName !== undefined) updates.receiverName = input.receiverName;
      if (input.receiverPhone !== undefined) updates.receiverPhone = input.receiverPhone;
      if (input.receiverEmail !== undefined) updates.receiverEmail = input.receiverEmail;
      if (input.pickupContactName !== undefined) updates.pickupContactName = input.pickupContactName;
      if (input.pickupContactPhone !== undefined) updates.pickupContactPhone = input.pickupContactPhone;
      if (input.pickupContactEmail !== undefined) updates.pickupContactEmail = input.pickupContactEmail;
      if (input.pickupDetails !== undefined) updates.pickupDetails = input.pickupDetails;
      if (input.dropoffDetails !== undefined) updates.dropoffDetails = input.dropoffDetails;
      if (input.deliveryNotes !== undefined) updates.deliveryNotes = input.deliveryNotes;
      if (input.scheduledDate !== undefined) {
        updates.scheduledDate = input.scheduledDate ? new Date(input.scheduledDate) : null;
      }
      if (input.isImmediate !== undefined) updates.isImmediate = input.isImmediate;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No changes provided" });
      }

      const updated = await storage.updateMove(id, updates);

      if (move.driverId && move.driver?.user) {
        try {
          const driverUser = move.driver.user;
          if (driverUser?.email) {
            const driverProfile = move.driver;
            const lang = getEmailLanguage(driverProfile.countryCode || move.countryCode || undefined);
            const customerUser = move.customer?.user;
            const customerName = customerUser
              ? `${customerUser.firstName || ''} ${customerUser.lastName || ''}`.trim()
              : "Cliente";
            const changedFields = Object.keys(updates);
            await sendOrderEditedNotificationToDriver({
              driverEmail: driverUser.email,
              driverName: driverUser.firstName || "Motorista",
              customerName,
              orderNumber: move.orderNumber || `#${move.id}`,
              changedFields,
              lang,
            });
          }
        } catch (emailErr) {
          console.error("Error sending edit notification to driver:", emailErr);
        }
      }

      res.json(stripBase64FromMove(updated));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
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

  app.get("/api/dashboard/customer-stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile) return res.status(404).json({ message: "Profile not found" });
      const stats = await storage.getCustomerStats(profile.id);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/dashboard/driver-stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const driverProfile = await storage.getProfileByRole(userId, 'driver');
      if (!driverProfile) return res.status(404).json({ message: "Driver profile not found" });
      const stats = await storage.getDriverStats(driverProfile.id);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/stats-by-app", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getStatsByApp();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/users-by-app/:appSource", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { appSource } = req.params;
      if (!['web_app', 'customer_app', 'driver_app'].includes(appSource)) {
        return res.status(400).json({ message: "Invalid app source" });
      }
      const profiles = await storage.getProfilesByApp(appSource);
      res.json(profiles);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ADMIN ROUTES
  // ============================================

  // Admin Bootstrap
  app.post(api.admin.bootstrap.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const userEmail = req.user.claims.email;
    const { secret } = req.body;
    
    const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
    if (!bootstrapSecret) {
      return res.status(400).json({ message: "Admin bootstrap not configured" });
    }
    
    if (secret !== bootstrapSecret) {
      return res.status(403).json({ message: "Invalid bootstrap secret" });
    }

    const profile = await storage.getProfile(userId);
    if (profile?.role === 'admin') {
      return res.status(400).json({ message: "You are already an admin." });
    }

    if (!profile) {
      // Create admin profile directly (bypasses invitation requirement)
      await storage.createProfile(userId, { role: 'admin', activeRole: 'admin' as any, registeredFrom: 'web_app' });
    } else {
      // Upgrade existing customer/driver to admin, keep canBeDriver status
      await storage.updateProfile(userId, { role: 'admin', activeRole: 'admin' as any });
    }

    // Auto-create an accepted invitation for this admin so they don't get blocked
    if (userEmail) {
      const existingInv = await storage.getInvitationByEmail(userEmail);
      if (!existingInv) {
        const inv = await storage.createInvitation({ email: userEmail, role: 'admin', invitedByUserId: userId });
        await storage.updateInvitationStatus(inv.id, 'accepted');
      }
    }

    await storage.createAuditLog({
      userId,
      action: 'admin_bootstrap',
      entityType: 'profile',
      entityId: userId,
      details: { message: 'Admin created via bootstrap', previousRole: profile?.role || 'none' } as any,
    });

    res.json({ message: "You are now an admin" });
  });

  // Invitation Check (for logged-in users, not admin-only)
  app.get('/api/invitations/check', isAuthenticated, async (req: any, res) => {
    const userEmail = req.user.claims.email;
    if (!userEmail) {
      return res.status(400).json({ invited: false, message: "No email associated with account" });
    }
    const invitation = await storage.getInvitationByEmail(userEmail);
    if (invitation) {
      return res.json({ invited: true, invitation });
    }
    // Check if user already has a profile (already accepted invitation)
    const profile = await storage.getProfile(req.user.claims.sub);
    if (profile) {
      return res.json({ invited: true, alreadyRegistered: true });
    }
    return res.json({ invited: false });
  });

  // Admin Invitations Management
  app.get('/api/admin/invitations', isAuthenticated, isAdmin, async (req: any, res) => {
    const list = await storage.listInvitations();
    res.json(list);
  });

  app.post('/api/admin/invitations', isAuthenticated, isAdmin, async (req: any, res) => {
    const { email, role } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: "Valid email is required" });
    }
    const validRoles = ['customer', 'driver', 'admin'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const existing = await storage.getInvitationByEmail(email);
    if (existing) {
      return res.status(400).json({ message: "This email already has a pending invitation" });
    }
    const invitation = await storage.createInvitation({
      email: email.toLowerCase().trim(),
      role: role || 'customer',
      invitedByUserId: req.user.claims.sub,
    });
    await storage.createAuditLog({
      userId: req.user.claims.sub,
      action: 'invitation_created',
      entityType: 'invitation',
      entityId: invitation.id.toString(),
      details: { email, role: role || 'customer' } as any,
    });
    res.json(invitation);
  });

  app.delete('/api/admin/invitations/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
    await storage.deleteInvitation(id);
    res.json({ ok: true });
  });

  app.patch('/api/admin/invitations/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
    if (!['pending', 'revoked'].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const updated = await storage.updateInvitationStatus(id, status);
    res.json(updated);
  });

  // Admin Shipments
  app.get(api.admin.shipments.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const { status, city, dateFrom, dateTo } = req.query;
    const filters: any = {};
    if (status) filters.status = status;
    if (city) filters.city = city;
    if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
    if (dateTo) filters.dateTo = new Date(dateTo as string);
    
    const allMoves = await storage.getAllMoves(filters);
    res.json(allMoves.map(stripBase64FromMove));
  });

  app.get(api.admin.shipments.get.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: "Shipment not found" });
    
    const paymentsData = await storage.getPaymentsByMove(id);
    res.json({ ...move, payments: paymentsData });
  });

  app.patch(api.admin.shipments.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    const { status, driverId, cancellationReason, pickupAddress, dropoffAddress, price, deliveryNotes, description } = req.body;
    
    const updates: any = {};
    if (status) {
      updates.status = status;
      if (status === 'completed') updates.completedAt = new Date();
      if (status === 'cancelled') {
        updates.cancelledAt = new Date();
        updates.cancellationReason = cancellationReason || 'Cancelled by admin';
      }
      if (status === 'in_progress') updates.inTransitAt = new Date();
      if (status === 'accepted') updates.acceptedAt = new Date();
    }
    if (driverId !== undefined) {
      updates.driverId = driverId;
      if (!updates.status) updates.status = 'accepted';
      updates.acceptedAt = new Date();
    }
    if (pickupAddress !== undefined) updates.pickupAddress = pickupAddress;
    if (dropoffAddress !== undefined) updates.dropoffAddress = dropoffAddress;
    if (price !== undefined) updates.price = price;
    if (deliveryNotes !== undefined) updates.deliveryNotes = deliveryNotes;
    if (description !== undefined) updates.description = description;
    
    const updated = await storage.updateMove(id, updates);
    
    await storage.createAuditLog({
      userId,
      action: 'shipment_update',
      entityType: 'move',
      entityId: String(id),
      details: { updates: req.body } as any,
    });
    
    res.json(stripBase64FromMove(updated));
  });

  app.delete(api.admin.shipments.delete.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    
    const move = await storage.getMove(id);
    if (!move) return res.status(404).json({ message: "Shipment not found" });
    
    await storage.deleteMove(id);
    
    await storage.createAuditLog({
      userId,
      action: 'shipment_delete',
      entityType: 'move',
      entityId: String(id),
      details: { deletedShipment: { id, status: move.status } } as any,
    });
    
    res.json({ message: "Shipment deleted successfully" });
  });

  // Admin Profiles
  app.get(api.admin.profiles.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const allProfiles = await storage.getAllProfiles();
    res.json(allProfiles);
  });

  app.patch(api.admin.profiles.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const adminUserId = req.user.claims.sub;
    const targetUserId = req.params.userId;
    const updates = req.body;
    
    const updated = await storage.updateProfile(targetUserId, updates);
    
    await storage.createAuditLog({
      userId: adminUserId,
      action: 'profile_update',
      entityType: 'profile',
      entityId: targetUserId,
      details: { updates } as any,
    });
    
    res.json(updated);
  });

  app.post('/api/admin/create-admin', isAuthenticated, isAdmin, isAdminMaster, async (req: any, res) => {
    try {
      const { email, password, firstName, lastName, adminLevel, adminPermissions } = z.object({
        email: z.string().email(),
        password: z.string().min(8)
          .regex(/[A-Z]/, "Password must contain uppercase")
          .regex(/[a-z]/, "Password must contain lowercase")
          .regex(/[0-9]/, "Password must contain a number")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Password must contain a special character"),
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        adminLevel: z.enum(['ultra', 'master', 'restricted']),
        adminPermissions: z.array(z.string()).optional().default([]),
      }).parse(req.body);

      if (adminLevel === 'ultra') {
        const ultraCount = await storage.getUltraAdminCount();
        if (ultraCount >= 2) {
          return res.status(400).json({ message: "Maximum of 2 Ultra Admin Masters reached" });
        }
      }

      const existingUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });
      
      if (existingUser) {
        const existingAdminProfile = await storage.getProfileByRole(existingUser.id, 'admin');
        if (existingAdminProfile) {
          return res.status(400).json({ message: t("auth.emailRegisteredAdmin", req) || "This email already has an admin profile" });
        }
        
        await storage.createProfile(existingUser.id, {
          role: 'admin',
          activeRole: 'admin' as any,
          adminLevel: adminLevel as any,
          adminPermissions: adminPermissions,
          registeredFrom: 'web_app',
        });
        
        if (!existingUser.emailVerified) {
          await db.update(users).set({ emailVerified: true, updatedAt: new Date() }).where(eq(users.id, existingUser.id));
        }

        await storage.createAuditLog({
          userId: req.user.claims.sub,
          action: 'admin_created',
          entityType: 'user',
          entityId: existingUser.id,
          details: { email, adminLevel, adminPermissions, addedToExisting: true } as any,
        });

        return res.status(201).json({ success: true, userId: existingUser.id, email });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const [newUser] = await db.insert(users).values({
        email,
        firstName,
        lastName,
        passwordHash,
        emailVerified: true,
      }).returning();

      await storage.createProfile(newUser.id, {
        role: 'admin',
        activeRole: 'admin' as any,
        adminLevel: adminLevel as any,
        adminPermissions: adminPermissions,
        registeredFrom: 'web_app',
      });

      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'admin_created',
        entityType: 'user',
        entityId: newUser.id,
        details: { email, adminLevel, adminPermissions } as any,
      });

      res.status(201).json({ success: true, userId: newUser.id, email });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Create admin error:", err);
      res.status(500).json({ message: "Erro ao criar administrador" });
    }
  });

  app.get('/api/admin/profiles', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allProfiles = await storage.getAllProfiles();
      res.json(allProfiles);
    } catch (err) {
      console.error("Get all profiles error:", err);
      res.status(500).json({ message: "Error fetching profiles" });
    }
  });

  app.patch('/api/admin/profiles/:userId', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const targetUserId = req.params.userId;
      const adminUserId = req.user.claims.sub;
      const updateData = req.body;

      const profile = await storage.getProfile(targetUserId);
      if (!profile) {
        return res.status(404).json({ message: "User not found" });
      }

      const profileFields: Record<string, any> = {};
      if (updateData.phone !== undefined) profileFields.phone = updateData.phone;
      if (updateData.whatsapp !== undefined) profileFields.whatsapp = updateData.whatsapp;
      if (updateData.cpf !== undefined) profileFields.cpf = updateData.cpf;
      if (updateData.preferredLanguage !== undefined) profileFields.preferredLanguage = updateData.preferredLanguage;
      if (updateData.isApproved !== undefined) profileFields.isApproved = updateData.isApproved;
      if (updateData.canBeDriver !== undefined) profileFields.canBeDriver = updateData.canBeDriver;

      if (Object.keys(profileFields).length > 0) {
        await db.update(profiles).set(profileFields).where(eq(profiles.userId, targetUserId));
      }

      const userFields: Record<string, any> = {};
      if (updateData.firstName !== undefined) userFields.firstName = updateData.firstName;
      if (updateData.lastName !== undefined) userFields.lastName = updateData.lastName;

      if (Object.keys(userFields).length > 0) {
        userFields.updatedAt = new Date();
        await db.update(users).set(userFields).where(eq(users.id, targetUserId));
      }

      await storage.createAuditLog({
        userId: adminUserId,
        action: 'user_updated',
        entityType: 'user',
        entityId: targetUserId,
        details: { changes: { ...profileFields, ...userFields } } as any,
      });

      const updatedProfile = await storage.getProfile(targetUserId);
      res.json(updatedProfile);
    } catch (err) {
      console.error("Update profile error:", err);
      res.status(500).json({ message: "Error updating profile" });
    }
  });

  app.delete('/api/admin/profiles/:userId', isAuthenticated, isAdmin, isAdminMaster, async (req: any, res) => {
    try {
      const targetUserId = req.params.userId;
      const adminUserId = req.user.claims.sub;
      const profileId = req.query.profileId ? parseInt(req.query.profileId as string) : undefined;
      
      if (targetUserId === adminUserId) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      if (profileId) {
        const targetProfile = await storage.getProfileById(profileId);
        if (!targetProfile || targetProfile.userId !== targetUserId) {
          return res.status(404).json({ message: "Profile not found" });
        }
        
        await storage.createAuditLog({
          userId: adminUserId,
          action: 'profile_deleted',
          entityType: 'profile',
          entityId: String(profileId),
          details: { 
            userId: targetUserId,
            role: targetProfile.role,
          } as any,
        });
        
        await storage.deleteProfile(profileId);
        
        const remaining = await storage.getProfilesByUserId(targetUserId);
        if (remaining.length === 0) {
          await db.delete(auditLogs).where(eq(auditLogs.userId, targetUserId));
          await db.delete(invitations).where(eq(invitations.invitedByUserId, targetUserId));
          await db.delete(users).where(eq(users.id, targetUserId));
        }
        
        return res.json({ success: true, deletedProfile: true, remainingProfiles: remaining.length });
      }

      const targetProfile = await storage.getProfile(targetUserId);
      if (!targetProfile) {
        return res.status(404).json({ message: "User not found" });
      }
      
      await storage.createAuditLog({
        userId: adminUserId,
        action: 'user_deleted',
        entityType: 'user',
        entityId: targetUserId,
        details: { 
          email: targetProfile.user?.email,
          role: targetProfile.role,
          name: `${targetProfile.user?.firstName} ${targetProfile.user?.lastName}`
        } as any,
      });
      
      await storage.deleteUser(targetUserId);
      
      res.json({ success: true });
    } catch (err) {
      console.error("Delete user error:", err);
      res.status(500).json({ message: "Error deleting user" });
    }
  });

  app.patch('/api/admin/update-admin/:userId', isAuthenticated, isAdmin, isAdminMaster, async (req: any, res) => {
    try {
      const targetUserId = req.params.userId;
      const { adminLevel, adminPermissions } = z.object({
        adminLevel: z.enum(['ultra', 'master', 'restricted']).optional(),
        adminPermissions: z.array(z.string()).optional(),
      }).parse(req.body);

      const profile = await storage.getProfile(targetUserId);
      if (!profile || profile.role !== 'admin') {
        return res.status(404).json({ message: "Admin não encontrado" });
      }

      if (adminLevel === 'ultra') {
        const ultraCount = await storage.getUltraAdminCount();
        if (ultraCount >= 2) {
          return res.status(400).json({ message: "Maximum of 2 Ultra Admin Masters reached" });
        }
      }

      const { ULTRA_ADMIN_EMAIL: ultraEmail } = await import("@shared/schema");
      if (profile.user?.email?.toLowerCase() === ultraEmail.toLowerCase() && adminLevel && adminLevel !== 'ultra') {
        return res.status(400).json({ message: "Cannot demote the permanent Ultra Admin Master" });
      }

      const updates: Record<string, any> = {};
      if (adminLevel !== undefined) updates.adminLevel = adminLevel;
      if (adminPermissions !== undefined) updates.adminPermissions = adminPermissions;

      const updated = await storage.updateProfile(targetUserId, updates);

      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'admin_updated',
        entityType: 'profile',
        entityId: targetUserId,
        details: { adminLevel, adminPermissions } as any,
      });

      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Erro ao atualizar admin" });
    }
  });

  // Admin Drivers
  app.get(api.admin.drivers.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const drivers = await storage.getDriverProfiles();
    res.json(drivers);
  });

  app.get(api.admin.drivers.get.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const driver = await storage.getDriverProfile(id);
    if (!driver) return res.status(404).json({ message: "Driver not found" });
    res.json(driver);
  });

  app.patch(api.admin.drivers.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const adminUserId = req.user.claims.sub;
    const profileId = parseInt(req.params.id);
    
    const driver = await storage.getDriverProfile(profileId);
    if (!driver) return res.status(404).json({ message: "Driver not found" });

    const updates = req.body;
    
    if (updates.verificationStatus === 'approved' && !driver.canBeDriver) {
      updates.canBeDriver = true;
      updates.role = 'driver';
      updates.activeRole = 'driver';
    }
    
    if (updates.verificationStatus === 'rejected') {
      updates.canBeDriver = false;
    }

    const updated = await storage.updateProfileById(profileId, updates);

    if (updates.profilePhotoUrl && driver.userId) {
      await storage.syncProfilePhoto(driver.userId, updates.profilePhotoUrl);
    }

    await storage.createAuditLog({
      userId: adminUserId,
      action: 'driver_update',
      entityType: 'profile',
      entityId: String(profileId),
      details: { updates } as any,
    });

    if (driver.userId && (updates.verificationStatus === 'approved' || updates.verificationStatus === 'rejected')) {
      const driverUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.id, driver.userId)
      });
      if (driverUser) {
        const lang = driver.preferredLanguage || undefined;
        const cc = driver.countryCode || undefined;
        if (updates.verificationStatus === 'approved') {
          sendDriverApprovedEmail(driverUser.email, driverUser.firstName || 'Driver', lang, cc).catch(() => {});
        } else if (updates.verificationStatus === 'rejected') {
          sendDriverRejectedEmail(driverUser.email, driverUser.firstName || 'Driver', updates.verificationNotes || '', lang, cc).catch(() => {});
        }
      }
    }

    res.json(updated);
  });

  app.delete(api.admin.drivers.delete.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const adminUserId = req.user.claims.sub;
    const profileId = parseInt(req.params.id);
    
    const driver = await storage.getDriverProfile(profileId);
    if (!driver) return res.status(404).json({ message: "Driver not found" });

    await storage.deleteUser(driver.userId);

    await storage.createAuditLog({
      userId: adminUserId,
      action: 'driver_deleted',
      entityType: 'profile',
      entityId: String(profileId),
      details: { 
        email: driver.user?.email,
        name: `${driver.user?.firstName} ${driver.user?.lastName}`
      } as any,
    });

    res.json({ message: "Driver deleted successfully" });
  });

  // Admin Countries
  app.get(api.admin.countries.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const allCountries = await storage.getCountries();
    res.json(allCountries);
  });

  app.post(api.admin.countries.create.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.admin.countries.create.input.parse(req.body);
      const country = await storage.createCountry(input as any);
      
      await storage.createAuditLog({
        userId,
        action: 'country_create',
        entityType: 'country',
        entityId: String(country.id),
        details: input as any,
      });
      
      res.status(201).json(country);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.admin.countries.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    const input = req.body;
    
    const country = await storage.updateCountry(id, input);
    
    await storage.createAuditLog({
      userId,
      action: 'country_update',
      entityType: 'country',
      entityId: String(id),
      details: input as any,
    });
    
    res.json(country);
  });

  app.delete('/api/admin/countries/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    try {
      await storage.deleteCountry(id);
      await storage.createAuditLog({
        userId,
        action: 'country_delete',
        entityType: 'country',
        entityId: String(id),
        details: {} as any,
      });
      res.json({ ok: true });
    } catch (err) {
      console.error("Delete country error:", err);
      res.status(500).json({ message: "Erro ao apagar país" });
    }
  });

  // Admin Cities
  app.get(api.admin.cities.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const countryId = req.query.countryId ? parseInt(req.query.countryId as string) : undefined;
    const allCities = await storage.getCities(countryId);
    res.json(allCities);
  });

  app.post(api.admin.cities.create.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.admin.cities.create.input.parse(req.body);
      const city = await storage.createCity(input as any);
      
      await storage.createAuditLog({
        userId,
        action: 'city_create',
        entityType: 'city',
        entityId: String(city.id),
        details: input as any,
      });
      
      res.status(201).json(city);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.admin.cities.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    const input = req.body;
    
    const city = await storage.updateCity(id, input);
    
    await storage.createAuditLog({
      userId,
      action: 'city_update',
      entityType: 'city',
      entityId: String(id),
      details: input as any,
    });
    
    res.json(city);
  });

  // Admin Pricing Rules
  app.get(api.admin.pricingRules.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const { countryId, cityId, vehicleType } = req.query;
    const filters: any = {};
    if (countryId) filters.countryId = parseInt(countryId as string);
    if (cityId) filters.cityId = parseInt(cityId as string);
    if (vehicleType) filters.vehicleType = vehicleType;
    
    const rules = await storage.getPricingRules(filters);
    res.json(rules);
  });

  app.get(api.admin.pricingRules.get.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const id = parseInt(req.params.id);
    const rule = await storage.getPricingRule(id);
    if (!rule) return res.status(404).json({ message: "Pricing rule not found" });
    res.json(rule);
  });

  app.post(api.admin.pricingRules.create.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.admin.pricingRules.create.input.parse(req.body);
      const rule = await storage.createPricingRule(input as any);
      
      await storage.createAuditLog({
        userId,
        action: 'pricing_rule_create',
        entityType: 'pricing_rule',
        entityId: String(rule.id),
        details: input as any,
      });
      
      res.status(201).json(rule);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.admin.pricingRules.update.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    
    const rule = await storage.updatePricingRule(id, req.body);
    
    await storage.createAuditLog({
      userId,
      action: 'pricing_rule_update',
      entityType: 'pricing_rule',
      entityId: String(id),
      details: req.body,
    });
    
    res.json(rule);
  });

  app.delete(api.admin.pricingRules.delete.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const id = parseInt(req.params.id);
    
    await storage.deletePricingRule(id);
    
    await storage.createAuditLog({
      userId,
      action: 'pricing_rule_delete',
      entityType: 'pricing_rule',
      entityId: String(id),
    });
    
    res.json({ message: "Pricing rule deleted" });
  });

  // Pricing Simulator
  app.post(api.admin.pricingRules.simulate.path, isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const input = api.admin.pricingRules.simulate.input.parse(req.body);
      const rule = await storage.getPricingRule(input.pricingRuleId);
      
      if (!rule) {
        return res.status(404).json({ message: "Pricing rule not found" });
      }

      const breakdown = calculatePrice(rule, {
        distanceKm: input.distanceKm,
        durationMin: input.durationMin,
        helpersCount: input.helpersCount,
        floorsCount: input.floorsCount,
        extraStopsCount: input.extraStopsCount,
        waitingMinutes: input.waitingMinutes,
        scheduledTime: input.scheduledTime ? new Date(input.scheduledTime) : undefined,
      });

      res.json(breakdown);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Admin Vehicle Types Management
  app.get('/api/admin/vehicle-types', isAuthenticated, isAdmin, async (_req: any, res) => {
    const types = await storage.getVehicleTypes();
    res.json(types);
  });

  app.put('/api/admin/vehicle-types/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = z.object({
        basePrice: z.number().min(0).optional(),
        pricePerKm: z.number().min(0).optional(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        maxWeight: z.number().min(0).optional(),
        maxVolume: z.string().optional(),
      }).parse(req.body);

      const updated = await storage.updateVehicleType(id, data);
      if (!updated) {
        return res.status(404).json({ message: "Vehicle type not found" });
      }

      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'vehicle_type_update',
        entityType: 'vehicle_type',
        entityId: String(id),
        details: data as any,
      });

      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Error updating vehicle type" });
    }
  });

  // Admin Audit Logs
  app.get(api.admin.auditLogs.list.path, isAuthenticated, isAdmin, async (req: any, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const logs = await storage.getAuditLogs(limit);
    res.json(logs);
  });

  // ─── Platform Settings Routes ───

  app.get('/api/settings/cancellation-policy', isAuthenticated, async (req: any, res) => {
    try {
      const feeSetting = await storage.getSetting('cancellation_fee_percentage');
      const windowSetting = await storage.getSetting('cancellation_window_minutes');
      res.json({
        feePercentage: feeSetting ? parseFloat(feeSetting.value) : 5,
        windowMinutes: windowSetting ? parseInt(windowSetting.value, 10) : 30,
      });
    } catch (err) {
      res.json({ feePercentage: 5, windowMinutes: 30 });
    }
  });

  app.get('/api/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const setting = await storage.getSetting(req.params.key);
      if (!setting) {
        return res.json({ key: req.params.key, value: null });
      }
      res.json(setting);
    } catch (err) {
      res.status(500).json({ message: "Error fetching setting" });
    }
  });

  app.put('/api/admin/settings/:key', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { value, description } = req.body;
      if (value === undefined || value === null) {
        return res.status(400).json({ message: "Value is required" });
      }
      const setting = await storage.upsertSetting(req.params.key, String(value), description);
      const userId = req.user.claims.sub;
      await storage.createAuditLog({
        userId,
        action: 'update_setting',
        entityType: 'platform_setting',
        entityId: req.params.key,
        details: { key: req.params.key, value: String(value) } as any,
      });
      res.json(setting);
    } catch (err) {
      res.status(500).json({ message: "Error updating setting" });
    }
  });

  // ─── Payment Routes ───

  app.post(api.payments.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const moveId = parseInt(req.params.id);
      const { method } = api.payments.create.input.parse(req.body);
      const userId = req.user.claims.sub;
      
      const move = await storage.getMove(moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });
      
      const profile = await storage.getProfile(userId);
      if (!profile || move.customerId !== profile.id) {
        return res.status(403).json({ message: t("move.unauthorized", req) });
      }
      
      if (move.paymentStatus === 'completed') {
        return res.status(400).json({ message: t("payment.alreadyPaid", req) });
      }

      const existingPayments = await storage.getPaymentsByMove(moveId);
      const pendingPayment = existingPayments.find(p => p.status === 'pending' || p.status === 'processing');
      if (pendingPayment) {
        await storage.updatePayment(pendingPayment.id, { status: 'failed' });
      }

      const payment = await storage.createPayment({
        moveId,
        provider: method === 'cash' ? 'manual' : 'demo',
        status: method === 'cash' ? 'completed' : 'processing',
        method,
        amount: move.price,
        currency: move.currency || 'BRL',
        metadata: { demo: true, initiatedBy: userId } as Record<string, any>,
      });

      if (method === 'cash') {
        await storage.updateMove(moveId, { paymentStatus: 'completed', paymentMethod: method });
        return res.json({ payment });
      }

      if (method === 'pix') {
        const pixCode = `00020126580014BR.GOV.BCB.PIX0136demo-${payment.id}-${Date.now()}520400005303986540${(move.price / 100).toFixed(2)}5802BR6009SAO PAULO`;
        await storage.updatePayment(payment.id, { 
          providerReference: `pix-demo-${payment.id}`,
          metadata: { ...payment.metadata, pixCode } as any
        });
        return res.json({ payment, pixCode });
      }

      if (method === 'card') {
        await storage.updatePayment(payment.id, {
          providerReference: `card-demo-${payment.id}`,
        });
        return res.json({ payment, clientSecret: `demo_secret_${payment.id}` });
      }

      res.json({ payment });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Payment creation error:", err);
      res.status(500).json({ message: t("payment.processingFailed", req) });
    }
  });

  app.get(api.payments.status.path, isAuthenticated, async (req: any, res) => {
    const moveId = parseInt(req.params.id);
    const userId = req.user.claims.sub;
    const move = await storage.getMove(moveId);
    if (!move) return res.status(404).json({ message: t("move.notFound", req) });
    
    const profile = await storage.getProfile(userId);
    if (!profile) return res.status(403).json({ message: t("move.unauthorized", req) });
    
    const isOwner = move.customerId === profile.id || move.driverId === profile.id;
    const isAdminUser = profile.role === 'admin';
    if (!isOwner && !isAdminUser) {
      return res.status(403).json({ message: "Not authorized to view this payment" });
    }
    
    const movePayments = await storage.getPaymentsByMove(moveId);
    res.json({
      payments: movePayments,
      paymentStatus: move.paymentStatus || 'pending',
    });
  });

  app.post(api.payments.confirm.path, isAuthenticated, async (req: any, res) => {
    try {
      const paymentId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
      if (!payment) return res.status(404).json({ message: t("payment.notFound", req) });
      
      const profile = await storage.getProfile(userId);
      if (!profile) return res.status(403).json({ message: t("move.unauthorized", req) });
      
      const move = await storage.getMove(payment.moveId);
      if (!move) return res.status(404).json({ message: t("move.notFound", req) });
      
      const isOwner = move.customerId === profile.id;
      const isAdminUser = profile.role === 'admin';
      if (!isOwner && !isAdminUser) {
        return res.status(403).json({ message: "Not authorized to confirm this payment" });
      }
      
      if (payment.status === 'completed') return res.status(400).json({ message: t("payment.alreadyConfirmed", req) });
      if (payment.status !== 'processing') return res.status(400).json({ message: t("payment.cannotConfirm", req) });

      const updated = await storage.updatePayment(paymentId, { status: 'completed' });
      await storage.updateMove(payment.moveId, { 
        paymentStatus: 'completed', 
        paymentMethod: payment.method 
      });

      res.json({ payment: updated });
    } catch (err) {
      console.error("Payment confirmation error:", err);
      res.status(500).json({ message: t("payment.confirmFailed", req) });
    }
  });

  // IP-based currency detection
  const COUNTRY_CURRENCY_MAP: Record<string, { currency: string; locale: string }> = {
    BR: { currency: "BRL", locale: "pt-BR" },
    US: { currency: "USD", locale: "en-US" },
    GB: { currency: "GBP", locale: "en-GB" },
    DE: { currency: "EUR", locale: "de-DE" },
    FR: { currency: "EUR", locale: "fr-FR" },
    ES: { currency: "EUR", locale: "es-ES" },
    IT: { currency: "EUR", locale: "it-IT" },
    PT: { currency: "EUR", locale: "pt-PT" },
    NL: { currency: "EUR", locale: "nl-NL" },
    BE: { currency: "EUR", locale: "fr-BE" },
    AT: { currency: "EUR", locale: "de-AT" },
    IE: { currency: "EUR", locale: "en-IE" },
    FI: { currency: "EUR", locale: "fi-FI" },
    GR: { currency: "EUR", locale: "el-GR" },
    AE: { currency: "AED", locale: "ar-AE" },
    SA: { currency: "SAR", locale: "ar-SA" },
    QA: { currency: "QAR", locale: "ar-QA" },
    KW: { currency: "KWD", locale: "ar-KW" },
    BH: { currency: "BHD", locale: "ar-BH" },
    OM: { currency: "OMR", locale: "ar-OM" },
    JP: { currency: "JPY", locale: "ja-JP" },
    CN: { currency: "CNY", locale: "zh-CN" },
    HK: { currency: "HKD", locale: "zh-HK" },
    KR: { currency: "KRW", locale: "ko-KR" },
    SG: { currency: "SGD", locale: "en-SG" },
    IN: { currency: "INR", locale: "en-IN" },
    TH: { currency: "THB", locale: "th-TH" },
    ID: { currency: "IDR", locale: "id-ID" },
    MY: { currency: "MYR", locale: "ms-MY" },
    PH: { currency: "PHP", locale: "en-PH" },
    TW: { currency: "TWD", locale: "zh-TW" },
    PK: { currency: "PKR", locale: "ur-PK" },
    BD: { currency: "BDT", locale: "bn-BD" },
    LK: { currency: "LKR", locale: "si-LK" },
    JO: { currency: "JOD", locale: "ar-JO" },
    LB: { currency: "LBP", locale: "ar-LB" },
    EG: { currency: "EGP", locale: "ar-EG" },
    ZA: { currency: "ZAR", locale: "en-ZA" },
    NG: { currency: "NGN", locale: "en-NG" },
    KE: { currency: "KES", locale: "en-KE" },
    MA: { currency: "MAD", locale: "ar-MA" },
    AU: { currency: "AUD", locale: "en-AU" },
    NZ: { currency: "NZD", locale: "en-NZ" },
    CA: { currency: "CAD", locale: "en-CA" },
    MX: { currency: "MXN", locale: "es-MX" },
    AR: { currency: "ARS", locale: "es-AR" },
    CL: { currency: "CLP", locale: "es-CL" },
    CO: { currency: "COP", locale: "es-CO" },
    PE: { currency: "PEN", locale: "es-PE" },
    VE: { currency: "VES", locale: "es-VE" },
    TR: { currency: "TRY", locale: "tr-TR" },
    RU: { currency: "RUB", locale: "ru-RU" },
    PL: { currency: "PLN", locale: "pl-PL" },
    CZ: { currency: "CZK", locale: "cs-CZ" },
    HU: { currency: "HUF", locale: "hu-HU" },
    RO: { currency: "RON", locale: "ro-RO" },
    SE: { currency: "SEK", locale: "sv-SE" },
    NO: { currency: "NOK", locale: "nb-NO" },
    DK: { currency: "DKK", locale: "da-DK" },
    CH: { currency: "CHF", locale: "de-CH" },
    IL: { currency: "ILS", locale: "he-IL" },
    VN: { currency: "VND", locale: "vi-VN" },
  };

  app.post('/api/quote-request', async (req, res) => {
    try {
      const { name, email, phone, whatsapp, clientType, hasInvoice, 
        cargoWeight, cargoLength, cargoWidth, cargoHeight, invoiceValue, cargoDescription, cargoPhotoUrl,
        pickupLocation, pickupNumber, pickupComplement, pickupNeighborhood, pickupCity, pickupState, pickupPostalCode,
        deliveryLocation, deliveryNumber, deliveryComplement, deliveryNeighborhood, deliveryCity, deliveryState, deliveryPostalCode,
        locale, currencyCode
      } = req.body;

      if (!name || !email || !phone || !clientType || !hasInvoice || !pickupLocation || !pickupCity || !deliveryLocation || !deliveryCity) {
        return res.status(400).json({ message: "All fields are required" });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Invalid email address" });
      }

      const formatFullAddress = (location: string, number: string, complement: string, neighborhood: string, city: string, state: string, postalCode: string) => {
        const parts = [location];
        if (number) parts.push(`N° ${number}`);
        if (complement) parts.push(complement);
        if (neighborhood) parts.push(neighborhood);
        if (city) parts.push(city);
        if (state) parts.push(state);
        if (postalCode) parts.push(postalCode);
        return parts.join(', ');
      };

      const fullPickup = formatFullAddress(pickupLocation, pickupNumber || '', pickupComplement || '', pickupNeighborhood || '', pickupCity, pickupState || '', pickupPostalCode || '');
      const fullDelivery = formatFullAddress(deliveryLocation, deliveryNumber || '', deliveryComplement || '', deliveryNeighborhood || '', deliveryCity, deliveryState || '', deliveryPostalCode || '');

      const sent = await sendQuoteRequestEmail({
        name,
        email,
        phone: phone || '',
        whatsapp: whatsapp || phone || '',
        clientType,
        hasInvoice,
        cargoWeight: cargoWeight || '',
        cargoLength: cargoLength || '',
        cargoWidth: cargoWidth || '',
        cargoHeight: cargoHeight || '',
        invoiceValue: invoiceValue || '',
        cargoDescription: cargoDescription || '',
        cargoPhotoUrl: cargoPhotoUrl || '',
        pickupLocation: fullPickup,
        deliveryLocation: fullDelivery,
        locale: locale || 'pt-BR',
        currencyCode: currencyCode || 'BRL',
      });

      res.json({ success: true, emailSent: sent });
    } catch (error) {
      console.error("Quote request error:", error);
      res.status(500).json({ message: "Failed to process quote request" });
    }
  });

  app.get('/api/geo/currency', async (req, res) => {
    try {
      const clientIp = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() 
        || req.socket.remoteAddress || '';
      
      const response = await fetch(`http://ip-api.com/json/${clientIp}?fields=countryCode,country`);
      if (!response.ok) throw new Error('Geolocation service unavailable');
      
      const data = await response.json() as { countryCode?: string; country?: string; status?: string };
      
      if (data.status === 'fail' || !data.countryCode) {
        return res.json({ currency: "USD", locale: "en-US", country: "US", detected: false });
      }
      
      const mapping = COUNTRY_CURRENCY_MAP[data.countryCode];
      if (mapping) {
        return res.json({ ...mapping, country: data.countryCode, detected: true });
      }
      
      res.json({ currency: "USD", locale: "en-US", country: data.countryCode, detected: true });
    } catch (err) {
      console.error("Geo currency detection error:", err);
      res.json({ currency: "USD", locale: "en-US", country: "US", detected: false });
    }
  });

  app.get('/api/exchange-rates', async (_req, res) => {
    try {
      const { getExchangeRates } = await import('./services/exchangeRate');
      const rates = await getExchangeRates();
      res.json(rates);
    } catch (err) {
      console.error("Error fetching exchange rates:", err);
      res.status(500).json({ message: "Error fetching exchange rates" });
    }
  });

  app.get('/api/settings', async (_req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.get('/api/settings/:key', async (req, res) => {
    const setting = await storage.getSetting(req.params.key);
    if (!setting) {
      return res.json({ key: req.params.key, value: null });
    }
    res.json(setting);
  });

  // ===== Ultra Admin Master Management =====
  app.post('/api/admin/promote-ultra', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const ultraCount = await storage.getUltraAdminCount();
      if (ultraCount >= 2) {
        return res.status(400).json({ message: "Maximum of 2 Ultra Admin Masters reached" });
      }
      const targetUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }
      const adminProfile = await storage.getProfileByRole(targetUser.id, 'admin');
      if (!adminProfile) {
        return res.status(400).json({ message: "User must be an admin first" });
      }
      if (adminProfile.adminLevel === 'ultra') {
        return res.status(400).json({ message: "User is already an Ultra Admin Master" });
      }
      await storage.updateProfileByRole(targetUser.id, 'admin', { adminLevel: 'ultra' as any });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'ultra_admin_promoted',
        entityType: 'profile',
        entityId: targetUser.id,
        details: { email } as any,
      });
      res.json({ success: true, email });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      console.error("Promote ultra admin error:", err);
      res.status(500).json({ message: "Error promoting ultra admin" });
    }
  });

  app.post('/api/admin/demote-ultra', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const { ULTRA_ADMIN_EMAIL } = await import("@shared/schema");
      if (email.toLowerCase() === ULTRA_ADMIN_EMAIL.toLowerCase()) {
        return res.status(400).json({ message: "Cannot demote the permanent Ultra Admin Master" });
      }
      const targetUser = await db.query.users.findFirst({
        where: (u, { eq: eq2 }) => eq2(u.email, email)
      });
      if (!targetUser) return res.status(404).json({ message: "User not found" });
      await storage.updateProfileByRole(targetUser.id, 'admin', { adminLevel: 'master' as any });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'ultra_admin_demoted',
        entityType: 'profile',
        entityId: targetUser.id,
        details: { email } as any,
      });
      res.json({ success: true });
    } catch (err) {
      console.error("Demote ultra admin error:", err);
      res.status(500).json({ message: "Error demoting ultra admin" });
    }
  });

  app.get('/api/admin/ultra-admins', isAuthenticated, isAdmin, async (req: any, res) => {
    const allProfiles = await storage.getAllProfiles();
    const ultraAdmins = allProfiles.filter(p => p.role === 'admin' && p.adminLevel === 'ultra');
    res.json(ultraAdmins);
  });

  // ===== Vehicle Admin Management =====
  app.put('/api/admin/vehicle-types/:id', isAuthenticated, isAdmin, isAdminMaster, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = z.object({
        name: z.string().optional(),
        description: z.string().optional(),
        maxWeight: z.number().min(0).optional(),
        maxVolume: z.string().optional(),
        basePrice: z.number().min(0).optional(),
        pricePerKm: z.number().min(0).optional(),
      }).parse(req.body);
      const updated = await storage.updateVehicleType(id, updates);
      if (!updated) return res.status(404).json({ message: "Vehicle type not found" });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'vehicle_type_updated',
        entityType: 'vehicle_type',
        entityId: String(id),
        details: updates as any,
      });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Error updating vehicle type" });
    }
  });

  // ===== Financial Routes (Ultra Admin Only) =====
  app.get('/api/ultra/financial/summary', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    const summary = await storage.getFinancialSummary();
    res.json(summary);
  });

  app.get('/api/ultra/financial/transactions', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    const { type, status, limit } = req.query;
    const transactions = await storage.getFinancialTransactions({
      type: type as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json(transactions);
  });

  app.post('/api/ultra/financial/transactions', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const data = z.object({
        type: z.enum(["deposit", "withdrawal", "transfer", "commission", "refund", "adjustment"]),
        amount: z.number().min(1),
        currency: z.string().default("BRL"),
        description: z.string().optional(),
        fromAccountId: z.string().optional(),
        toAccountId: z.string().optional(),
        reference: z.string().optional(),
        bankDetails: z.record(z.any()).optional(),
      }).parse(req.body);
      const tx = await storage.createFinancialTransaction({
        ...data,
        status: 'pending',
        createdBy: req.user.claims.sub,
      });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'financial_transaction_created',
        entityType: 'financial_transaction',
        entityId: String(tx.id),
        details: data as any,
      });
      res.status(201).json(tx);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Error creating transaction" });
    }
  });

  app.patch('/api/ultra/financial/transactions/:id', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = z.object({ status: z.enum(["pending", "processing", "completed", "failed", "cancelled"]) }).parse(req.body);
      const updated = await storage.updateFinancialTransaction(id, {
        status: status as any,
        processedAt: status === 'completed' || status === 'failed' ? new Date() : undefined,
      });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'financial_transaction_updated',
        entityType: 'financial_transaction',
        entityId: String(id),
        details: { status } as any,
      });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Error updating transaction" });
    }
  });

  app.get('/api/ultra/withdrawals', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    const { userId, status } = req.query;
    const requests = await storage.getWithdrawalRequests({
      userId: userId as string,
      status: status as string,
    });
    res.json(requests);
  });

  app.post('/api/ultra/withdrawals', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const data = z.object({
        userId: z.string(),
        amount: z.number().min(1),
        currency: z.string().default("BRL"),
        bankName: z.string().optional(),
        bankAgency: z.string().optional(),
        bankAccount: z.string().optional(),
        pixKey: z.string().optional(),
        notes: z.string().optional(),
      }).parse(req.body);
      const req2 = await storage.createWithdrawalRequest({
        ...data,
        status: 'pending',
      });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'withdrawal_created',
        entityType: 'withdrawal_request',
        entityId: String(req2.id),
        details: data as any,
      });
      res.status(201).json(req2);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Error creating withdrawal" });
    }
  });

  app.patch('/api/ultra/withdrawals/:id', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, notes } = z.object({
        status: z.enum(["pending", "processing", "completed", "failed", "cancelled"]),
        notes: z.string().optional(),
      }).parse(req.body);
      const updated = await storage.updateWithdrawalRequest(id, {
        status: status as any,
        notes: notes || undefined,
        processedBy: req.user.claims.sub,
        processedAt: status === 'completed' || status === 'failed' ? new Date() : undefined,
      });
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'withdrawal_updated',
        entityType: 'withdrawal_request',
        entityId: String(id),
        details: { status, notes } as any,
      });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Error updating withdrawal" });
    }
  });

  // ===== Reports (Ultra Admin) =====
  app.get('/api/ultra/reports/overview', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getDashboardStats();
      const financialSummary = await storage.getFinancialSummary();
      const recentTransactions = await storage.getFinancialTransactions({ limit: 10 });
      const pendingWithdrawals = await storage.getWithdrawalRequests({ status: 'pending' });
      const allProfiles = await storage.getAllProfiles();
      const adminProfiles = allProfiles.filter(p => p.role === 'admin');
      const driverProfiles = allProfiles.filter(p => p.role === 'driver');
      const customerProfiles = allProfiles.filter(p => p.role === 'customer');
      
      res.json({
        stats,
        financialSummary,
        recentTransactions,
        pendingWithdrawals: pendingWithdrawals.length,
        adminCount: adminProfiles.length,
        driverCount: driverProfiles.length,
        customerCount: customerProfiles.length,
        ultraAdmins: adminProfiles.filter(p => p.adminLevel === 'ultra').map(p => ({
          email: p.user?.email,
          name: `${p.user?.firstName || ''} ${p.user?.lastName || ''}`.trim(),
        })),
      });
    } catch (err) {
      console.error("Report overview error:", err);
      res.status(500).json({ message: "Error generating report" });
    }
  });

  app.get('/api/ultra/reports/moves', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const { dateFrom, dateTo, status, city } = req.query;
      const filters: any = {};
      if (status) filters.status = status;
      if (city) filters.city = city;
      if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
      if (dateTo) filters.dateTo = new Date(dateTo as string);
      const allMoves = await storage.getAllMoves(filters);
      const totalRevenue = allMoves.filter(m => m.status === 'completed').reduce((sum, m) => sum + m.price, 0);
      res.json({
        moves: allMoves,
        totalCount: allMoves.length,
        completedCount: allMoves.filter(m => m.status === 'completed').length,
        cancelledCount: allMoves.filter(m => m.status === 'cancelled').length,
        pendingCount: allMoves.filter(m => m.status === 'pending').length,
        totalRevenue,
      });
    } catch (err) {
      console.error("Report moves error:", err);
      res.status(500).json({ message: "Error generating moves report" });
    }
  });

  app.get('/api/ultra/reports/drivers', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const driverProfiles = await storage.getDriverProfiles();
      const driversWithEarnings = driverProfiles.map(d => ({
        id: d.id,
        userId: d.userId,
        name: `${d.user?.firstName || ''} ${d.user?.lastName || ''}`.trim(),
        email: d.user?.email,
        phone: d.phone,
        vehicleType: d.vehicleType?.name,
        rating: d.rating,
        totalMoves: d.totalMoves,
        totalEarnings: d.totalEarnings,
        pendingEarnings: d.pendingEarnings,
        withdrawnEarnings: d.withdrawnEarnings,
        isAvailable: d.isAvailable,
        verificationStatus: d.verificationStatus,
      }));
      res.json({ drivers: driversWithEarnings, totalDrivers: driversWithEarnings.length });
    } catch (err) {
      console.error("Report drivers error:", err);
      res.status(500).json({ message: "Error generating drivers report" });
    }
  });

  app.get('/api/ultra/reports/financial', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    try {
      const summary = await storage.getFinancialSummary();
      const transactions = await storage.getFinancialTransactions({ limit: 500 });
      const withdrawals = await storage.getWithdrawalRequests({});
      const auditLogsList = await storage.getAuditLogs(200);
      const financialAudits = auditLogsList.filter(a => 
        a.action.includes('financial') || a.action.includes('withdrawal') || a.action.includes('payment')
      );
      res.json({
        summary,
        transactions,
        withdrawals,
        auditTrail: financialAudits,
      });
    } catch (err) {
      console.error("Financial report error:", err);
      res.status(500).json({ message: "Error generating financial report" });
    }
  });

  // Bank API integration placeholder
  app.post('/api/ultra/bank/connect', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    res.json({
      message: "Bank API integration endpoint ready. Configure bank credentials in platform settings.",
      supportedBanks: ["Banco do Brasil", "Itau", "Bradesco", "Santander", "Nubank", "Inter", "C6 Bank"],
      requiredFields: ["bankCode", "agencyNumber", "accountNumber", "accountType", "apiKey"],
      status: "awaiting_configuration",
    });
  });

  app.get('/api/ultra/bank/status', isAuthenticated, isAdmin, isUltraAdmin, async (req: any, res) => {
    const bankConfig = await storage.getSetting('bank_api_config');
    res.json({
      configured: !!bankConfig,
      status: bankConfig ? 'connected' : 'not_configured',
    });
  });

  // =============================================
  // Driver App Mobile API Endpoints
  // =============================================

  function formatDriverResponse(user: any, profile: any) {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: profile?.phone || null,
      countryCode: profile?.countryCode || null,
      documentNumber: profile?.cpf || null,
      country: "Brasil",
      vehiclePlate: profile?.licensePlate || null,
      vehicleModel: profile?.vehicleModel || null,
      vehicleColor: profile?.vehicleColor || null,
      vehicleType: profile?.vehicleTypeId || null,
      photoUrl: user.profileImageUrl || profile?.profilePhotoUrl || null,
      rating: profile?.rating || 5.0,
      totalTrips: profile?.totalMoves || 0,
      isActive: profile?.isAvailable ?? true,
      isVerified: profile?.verificationStatus || "pending",
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  app.post('/api/drivers/login', async (req, res) => {
    try {
      const { email, password } = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      }).parse(req.body);

      const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
      if (!user) {
        return res.status(401).json({ message: "Email or password incorrect" });
      }

      if (!user.passwordHash) {
        return res.status(401).json({ message: "Email or password incorrect" });
      }

      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Email or password incorrect" });
      }

      const [profile] = await db.select().from(profiles).where(
        and(eq(profiles.userId, user.id), eq(profiles.role, 'driver'))
      ).limit(1);

      if (!profile) {
        return res.status(401).json({ message: "No driver profile found for this account" });
      }

      if (!profile.isAvailable) {
        return res.status(403).json({ message: "Account is deactivated" });
      }

      const token = generateDriverToken(user.id);
      res.json({ ...formatDriverResponse(user, profile), token });
    } catch (err: any) {
      if (err?.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid request data", errors: err.errors });
      }
      console.error("Driver login error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post('/api/drivers/register', async (req, res) => {
    try {
      const input = z.object({
        firstName: z.string().min(2),
        lastName: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(8),
        countryCode: z.string().default("+55"),
        documentNumber: z.string().optional(),
        country: z.string().default("Brasil"),
        password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres")
          .regex(/[A-Z]/, "Senha deve conter pelo menos uma letra maiúscula")
          .regex(/[a-z]/, "Senha deve conter pelo menos uma letra minúscula")
          .regex(/[0-9]/, "Senha deve conter pelo menos um número")
          .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/, "Senha deve conter pelo menos um caractere especial"),
      }).parse(req.body);

      const existingUser = await db.select().from(users).where(eq(users.email, input.email.toLowerCase())).limit(1);
      if (existingUser.length > 0) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);

      const result = await db.transaction(async (tx) => {
        const [newUser] = await tx.insert(users).values({
          email: input.email.toLowerCase(),
          firstName: input.firstName,
          lastName: input.lastName,
          passwordHash,
          emailVerified: false,
        }).returning();

        const [newProfile] = await tx.insert(profiles).values({
          userId: newUser.id,
          role: 'driver',
          activeRole: 'driver',
          phone: input.phone,
          countryCode: input.countryCode,
          cpf: input.documentNumber || null,
          canBeDriver: true,
          isAvailable: true,
          verificationStatus: 'pending',
        }).returning();

        return { user: newUser, profile: newProfile };
      });

      sendDriverAccountCreatedEmail(
        result.user.email,
        result.user.firstName || input.firstName,
        result.profile.preferredLanguage || undefined,
        input.countryCode
      ).catch(err => console.error("Failed to send driver account created email:", err));

      const token = generateDriverToken(result.user.id);
      res.status(201).json({ ...formatDriverResponse(result.user, result.profile), token });
    } catch (err: any) {
      if (err?.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid request data", errors: err.errors });
      }
      console.error("Driver register error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get('/api/drivers/:id', verifyDriverToken, async (req: any, res) => {
    try {
      const { id } = req.params;

      if (req.driverUserId !== id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!user) {
        return res.status(404).json({ message: "Driver not found" });
      }

      const [profile] = await db.select().from(profiles).where(
        and(eq(profiles.userId, id), eq(profiles.role, 'driver'))
      ).limit(1);

      if (!profile) {
        return res.status(404).json({ message: "Driver profile not found" });
      }

      res.json(formatDriverResponse(user, profile));
    } catch (err) {
      console.error("Get driver error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put('/api/drivers/:id', verifyDriverToken, async (req: any, res) => {
    try {
      const { id } = req.params;

      if (req.driverUserId !== id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const input = z.object({
        firstName: z.string().min(2).optional(),
        lastName: z.string().min(2).optional(),
        photoUrl: z.string().optional(),
        phone: z.string().min(8).optional(),
        countryCode: z.string().optional(),
        vehiclePlate: z.string().optional(),
        vehicleModel: z.string().optional(),
        vehicleColor: z.string().optional(),
      }).parse(req.body);

      const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!user) {
        return res.status(404).json({ message: "Driver not found" });
      }

      const userUpdates: Record<string, any> = {};
      if (input.firstName !== undefined) userUpdates.firstName = input.firstName;
      if (input.lastName !== undefined) userUpdates.lastName = input.lastName;
      if (input.photoUrl !== undefined) userUpdates.profileImageUrl = input.photoUrl;

      if (Object.keys(userUpdates).length > 0) {
        userUpdates.updatedAt = new Date();
        await db.update(users).set(userUpdates).where(eq(users.id, id));
      }

      const profileUpdates: Record<string, any> = {};
      if (input.phone !== undefined) profileUpdates.phone = input.phone;
      if (input.whatsapp !== undefined) profileUpdates.whatsapp = input.whatsapp;
      if (input.countryCode !== undefined) profileUpdates.countryCode = input.countryCode;
      if (input.vehiclePlate !== undefined) profileUpdates.licensePlate = input.vehiclePlate;
      if (input.vehicleModel !== undefined) profileUpdates.vehicleModel = input.vehicleModel;
      if (input.vehicleColor !== undefined) profileUpdates.vehicleColor = input.vehicleColor;

      if (Object.keys(profileUpdates).length > 0) {
        await db.update(profiles).set(profileUpdates).where(
          and(eq(profiles.userId, id), eq(profiles.role, 'driver'))
        );
      }

      const [updatedUser] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      const [updatedProfile] = await db.select().from(profiles).where(
        and(eq(profiles.userId, id), eq(profiles.role, 'driver'))
      ).limit(1);

      res.json(formatDriverResponse(updatedUser, updatedProfile));
    } catch (err: any) {
      if (err?.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid request data", errors: err.errors });
      }
      console.error("Update driver error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // One-time data migration: set registeredFrom for existing profiles that still have the default
  (async () => {
    try {
      await db.update(profiles).set({ registeredFrom: 'driver_app' }).where(and(eq(profiles.role, 'driver'), eq(profiles.registeredFrom, 'web_app')));
      await db.update(profiles).set({ registeredFrom: 'customer_app' }).where(and(eq(profiles.role, 'customer'), eq(profiles.registeredFrom, 'web_app')));
      console.log('[migration] registeredFrom field updated for existing profiles');
    } catch (err) {
      console.error('[migration] registeredFrom update failed:', err);
    }
  })();

  return httpServer;
}
