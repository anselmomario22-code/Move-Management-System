import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, pgEnum, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Import Auth models
export * from "./models/auth";
import { users } from "./models/auth";

// Enums
export const roleEnum = pgEnum("role", ["customer", "driver", "admin"]);
export const moveStatusEnum = pgEnum("move_status", ["pending", "accepted", "in_progress", "completed", "cancelled"]);
export const vehicleTypeEnum = pgEnum("vehicle_type", ["motorcycle", "sedan", "minivan", "panelvan", "light_truck", "medium_truck", "heavy_truck"]);

// Vehicle Types Reference
export const vehicleTypes = pgTable("vehicle_types", {
  id: serial("id").primaryKey(),
  type: vehicleTypeEnum("type").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  maxWeight: integer("max_weight"), // in kg
  maxVolume: text("max_volume"), // e.g. "2m x 1.5m x 1.2m"
  basePrice: integer("base_price").notNull(), // in cents
  pricePerKm: integer("price_per_km").notNull(), // in cents
  icon: text("icon"), // icon name
});

// Driver verification status
export const verificationStatusEnum = pgEnum("verification_status", ["pending", "approved", "rejected"]);

// Profiles (Extends User)
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: roleEnum("role").default("customer").notNull(),
  phone: text("phone"),
  bio: text("bio"),
  vehicleTypeId: integer("vehicle_type_id").references(() => vehicleTypes.id),
  licensePlate: text("license_plate"),
  rating: real("rating").default(5.0),
  totalMoves: integer("total_moves").default(0),
  isAvailable: boolean("is_available").default(true),
  
  // Dual-role support: users can be both customers and drivers
  canBeDriver: boolean("can_be_driver").default(false), // whether user is also approved as driver
  activeRole: roleEnum("active_role").default("customer"), // which role they're currently using
  driverApplicationDate: timestamp("driver_application_date"), // when they applied to become driver
  
  // Driver KYC Documents
  driverLicenseUrl: text("driver_license_url"),
  vehicleRegistrationUrl: text("vehicle_registration_url"),
  insuranceUrl: text("insurance_url"),
  profilePhotoUrl: text("profile_photo_url"),
  verificationStatus: verificationStatusEnum("verification_status").default("pending"),
  verificationNotes: text("verification_notes"),
  
  // Earnings
  totalEarnings: integer("total_earnings").default(0), // in cents
  pendingEarnings: integer("pending_earnings").default(0), // in cents
  withdrawnEarnings: integer("withdrawn_earnings").default(0), // in cents
});

// Moves
export const moves = pgTable("moves", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => profiles.id),
  driverId: integer("driver_id").references(() => profiles.id),
  vehicleTypeId: integer("vehicle_type_id").notNull().references(() => vehicleTypes.id),
  
  // Locations with coordinates
  pickupAddress: text("pickup_address").notNull(),
  pickupDetails: text("pickup_details"),
  pickupLat: real("pickup_lat"),
  pickupLng: real("pickup_lng"),
  dropoffAddress: text("dropoff_address").notNull(),
  dropoffDetails: text("dropoff_details"),
  dropoffLat: real("dropoff_lat"),
  dropoffLng: real("dropoff_lng"),
  
  // Driver live location
  driverLat: real("driver_lat"),
  driverLng: real("driver_lng"),
  driverLocationUpdatedAt: timestamp("driver_location_updated_at"),
  
  // Distance & Time
  distanceKm: real("distance_km"),
  estimatedMinutes: integer("estimated_minutes"),
  
  // Schedule
  scheduledDate: timestamp("scheduled_date"),
  isImmediate: boolean("is_immediate").default(true),
  
  // Details
  description: text("description"),
  itemCount: integer("item_count").default(1),
  requiresHelper: boolean("requires_helper").default(false),
  
  // Proof of delivery
  proofPhotoUrl: text("proof_photo_url"),
  signatureUrl: text("signature_url"),
  deliveryNotes: text("delivery_notes"),
  
  // Status & Price
  status: moveStatusEnum("status").default("pending").notNull(),
  price: integer("price").notNull(), // In cents
  tip: integer("tip").default(0),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  pickedUpAt: timestamp("picked_up_at"),
  completedAt: timestamp("completed_at"),
});

// Reviews
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  moveId: integer("move_id").notNull().references(() => moves.id),
  reviewerId: integer("reviewer_id").notNull().references(() => profiles.id),
  targetId: integer("target_id").notNull().references(() => profiles.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const profilesRelations = relations(profiles, ({ one, many }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
  vehicleType: one(vehicleTypes, {
    fields: [profiles.vehicleTypeId],
    references: [vehicleTypes.id],
  }),
  movesAsCustomer: many(moves, { relationName: "customerMoves" }),
  movesAsDriver: many(moves, { relationName: "driverMoves" }),
}));

export const movesRelations = relations(moves, ({ one }) => ({
  customer: one(profiles, {
    fields: [moves.customerId],
    references: [profiles.id],
    relationName: "customerMoves",
  }),
  driver: one(profiles, {
    fields: [moves.driverId],
    references: [profiles.id],
    relationName: "driverMoves",
  }),
  vehicleType: one(vehicleTypes, {
    fields: [moves.vehicleTypeId],
    references: [vehicleTypes.id],
  }),
}));

// Schemas
export const insertVehicleTypeSchema = createInsertSchema(vehicleTypes).omit({ id: true });
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertMoveSchema = createInsertSchema(moves).omit({ id: true, createdAt: true, status: true, driverId: true, acceptedAt: true, completedAt: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true, createdAt: true });

// Types
export type VehicleType = typeof vehicleTypes.$inferSelect;
export type InsertVehicleType = z.infer<typeof insertVehicleTypeSchema>;
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Move = typeof moves.$inferSelect;
export type InsertMove = z.infer<typeof insertMoveSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;

// Extended types for API responses
export type MoveWithDetails = Move & {
  customer?: Profile & { user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null } };
  driver?: Profile & { user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null } };
  vehicleType?: VehicleType;
};

export type ProfileWithUser = Profile & {
  user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null; email: string | null };
  vehicleType?: VehicleType;
};
