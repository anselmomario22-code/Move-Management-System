import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, pgEnum, real, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";

export * from "./models/auth";
import { users } from "./models/auth";

export const roleEnum = pgEnum("role", ["customer", "driver", "admin"]);
export const accountTypeEnum = pgEnum("account_type", ["person", "company"]);
export const adminLevelEnum = pgEnum("admin_level", ["ultra", "master", "restricted"]);
export const registeredFromEnum = pgEnum("registered_from", ["web_app", "customer_app", "driver_app"]);
export const moveStatusEnum = pgEnum("move_status", ["pending", "accepted", "in_progress", "completed", "cancelled"]);
export const vehicleTypeEnum = pgEnum("vehicle_type", ["motorcycle", "sedan", "minivan", "panelvan", "light_truck", "medium_truck", "heavy_truck", "refrigerated_van", "freezer"]);
export const verificationStatusEnum = pgEnum("verification_status", ["pending", "approved", "rejected"]);

export const shipmentStatusEnum = pgEnum("shipment_status", [
  "created", "assigned", "driver_en_route", "picked_up", "in_transit", "delivered", "cancelled"
]);

export const paymentStatusEnum = pgEnum("payment_status", ["pending", "processing", "completed", "failed", "refunded"]);
export const paymentMethodEnum = pgEnum("payment_method", ["pix", "card", "cash", "boleto", "apple_pay", "google_pay", "bank_transfer", "wire_transfer", "demo"]);
export const invitationStatusEnum = pgEnum("invitation_status", ["pending", "accepted", "revoked"]);

export const countries = pgTable("countries", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 5 }).notNull().unique(),
  name: text("name").notNull(),
  currency: varchar("currency", { length: 10 }).notNull(),
  timezone: text("timezone").notNull(),
  defaultLanguage: varchar("default_language", { length: 10 }).notNull().default("en"),
  isEnabled: boolean("is_enabled").default(true),
  paymentProviders: jsonb("payment_providers").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
  countryId: integer("country_id").notNull().references(() => countries.id),
  name: text("name").notNull(),
  state: text("state"),
  isEnabled: boolean("is_enabled").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pricingRules = pgTable("pricing_rules", {
  id: serial("id").primaryKey(),
  countryId: integer("country_id").notNull().references(() => countries.id),
  cityId: integer("city_id").references(() => cities.id),
  vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
  serviceType: text("service_type").notNull().default("moving"),
  baseFare: integer("base_fare").notNull().default(0),
  perKm: integer("per_km").notNull().default(0),
  perMin: integer("per_min").notNull().default(0),
  minFare: integer("min_fare").notNull().default(0),
  peakMultiplier: real("peak_multiplier").default(1.0),
  nightMultiplier: real("night_multiplier").default(1.0),
  waitingFeePer10min: integer("waiting_fee_per_10min").default(0),
  helpersFeeEach: integer("helpers_fee_each").default(0),
  extraStopFee: integer("extra_stop_fee").default(0),
  stairsFeePerFloor: integer("stairs_fee_per_floor").default(0),
  gracePeriodMinutes: integer("grace_period_minutes").default(10),
  currency: varchar("currency", { length: 10 }).notNull().default("BRL"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  moveId: integer("move_id").notNull().references(() => moves.id),
  provider: text("provider").notNull(),
  providerReference: text("provider_reference"),
  status: paymentStatusEnum("status").default("pending").notNull(),
  method: paymentMethodEnum("method"),
  amount: integer("amount").notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("BRL"),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invitations = pgTable("invitations", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  role: roleEnum("role").default("customer").notNull(),
  status: invitationStatusEnum("status").default("pending").notNull(),
  invitedByUserId: varchar("invited_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vehicleTypes = pgTable("vehicle_types", {
  id: serial("id").primaryKey(),
  type: vehicleTypeEnum("type").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  maxWeight: integer("max_weight"),
  maxVolume: text("max_volume"),
  basePrice: integer("base_price").notNull(),
  pricePerKm: integer("price_per_km").notNull(),
  icon: text("icon"),
});

export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: roleEnum("role").default("customer").notNull(),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  bio: text("bio"),
  vehicleTypeId: integer("vehicle_type_id").references(() => vehicleTypes.id),
  licensePlate: text("license_plate"),
  rating: real("rating").default(5.0),
  totalMoves: integer("total_moves").default(0),
  isAvailable: boolean("is_available").default(true),
  canBeDriver: boolean("can_be_driver").default(false),
  activeRole: roleEnum("active_role").default("customer"),
  driverApplicationDate: timestamp("driver_application_date"),
  driverLicenseUrl: text("driver_license_url"),
  vehicleRegistrationUrl: text("vehicle_registration_url"),
  insuranceUrl: text("insurance_url"),
  profilePhotoUrl: text("profile_photo_url"),
  verificationStatus: verificationStatusEnum("verification_status").default("pending"),
  verificationNotes: text("verification_notes"),
  totalEarnings: integer("total_earnings").default(0),
  pendingEarnings: integer("pending_earnings").default(0),
  withdrawnEarnings: integer("withdrawn_earnings").default(0),
  preferredLanguage: varchar("preferred_language", { length: 10 }).default("en"),
  countryCode: varchar("country_code", { length: 5 }),
  accountType: accountTypeEnum("account_type").default("person"),
  companyName: text("company_name"),
  cnpj: varchar("cnpj", { length: 18 }),
  tradingName: text("trading_name"),
  stateRegistration: text("state_registration"),
  companyAddress: text("company_address"),
  companyPhone: text("company_phone"),
  companyEmail: text("company_email"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  driverLicenseNumber: text("driver_license_number"),
  driverLicenseExpiry: text("driver_license_expiry"),
  vehicleModel: text("vehicle_model"),
  vehicleYear: text("vehicle_year"),
  vehicleColor: text("vehicle_color"),
  city: text("city"),
  state: text("state"),
  address: text("address"),
  cpf: varchar("cpf", { length: 14 }),
  dateOfBirth: text("date_of_birth"),
  streetAddress: text("street_address"),
  addressNumber: text("address_number"),
  neighborhood: text("neighborhood"),
  zipCode: text("zip_code"),
  verificationVideoUrl: text("verification_video_url"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  adminLevel: adminLevelEnum("admin_level"),
  adminPermissions: jsonb("admin_permissions").$type<string[]>().default([]),
  registeredFrom: registeredFromEnum("registered_from").default("web_app"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const moves = pgTable("moves", {
  id: serial("id").primaryKey(),
  orderNumber: varchar("order_number", { length: 20 }),
  customerId: integer("customer_id").notNull().references(() => profiles.id),
  driverId: integer("driver_id").references(() => profiles.id),
  vehicleTypeId: integer("vehicle_type_id").notNull().references(() => vehicleTypes.id),
  receiverName: text("receiver_name"),
  receiverPhone: text("receiver_phone"),
  receiverEmail: text("receiver_email"),
  pickupContactName: text("pickup_contact_name"),
  pickupContactPhone: text("pickup_contact_phone"),
  pickupContactEmail: text("pickup_contact_email"),
  pickupAddress: text("pickup_address").notNull(),
  pickupDetails: text("pickup_details"),
  pickupLat: real("pickup_lat"),
  pickupLng: real("pickup_lng"),
  pickupPlaceId: text("pickup_place_id"),
  pickupPostalCode: text("pickup_postal_code"),
  pickupCity: text("pickup_city"),
  pickupCountryCode: varchar("pickup_country_code", { length: 5 }),
  dropoffAddress: text("dropoff_address").notNull(),
  dropoffDetails: text("dropoff_details"),
  dropoffLat: real("dropoff_lat"),
  dropoffLng: real("dropoff_lng"),
  dropoffPlaceId: text("dropoff_place_id"),
  dropoffPostalCode: text("dropoff_postal_code"),
  dropoffCity: text("dropoff_city"),
  dropoffCountryCode: varchar("dropoff_country_code", { length: 5 }),
  driverLat: real("driver_lat"),
  driverLng: real("driver_lng"),
  driverLocationUpdatedAt: timestamp("driver_location_updated_at"),
  distanceKm: real("distance_km"),
  estimatedMinutes: integer("estimated_minutes"),
  scheduledDate: timestamp("scheduled_date"),
  isImmediate: boolean("is_immediate").default(true),
  description: text("description"),
  itemCount: integer("item_count").default(1),
  requiresHelper: boolean("requires_helper").default(false),
  helpersCount: integer("helpers_count").default(0),
  floorsCount: integer("floors_count").default(0),
  extraStopsCount: integer("extra_stops_count").default(0),
  waitingMinutes: integer("waiting_minutes").default(0),
  cargoPhotoUrl: text("cargo_photo_url"),
  proofPhotoUrl: text("proof_photo_url"),
  signatureUrl: text("signature_url"),
  deliveryNotes: text("delivery_notes"),
  status: moveStatusEnum("status").default("pending").notNull(),
  price: integer("price").notNull(),
  priceBreakdown: jsonb("price_breakdown").$type<PriceBreakdown>(),
  currency: varchar("currency", { length: 10 }).default("BRL"),
  insuranceCost: integer("insurance_cost").default(0),
  invoiceValue: integer("invoice_value").default(0),
  tip: integer("tip").default(0),
  paymentStatus: paymentStatusEnum("payment_status").default("pending"),
  paymentMethod: paymentMethodEnum("payment_method_used"),
  cancellationReason: text("cancellation_reason"),
  countryCode: varchar("country_code", { length: 5 }),
  cityName: text("city_name"),
  routeCache: jsonb("route_cache").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  pickedUpAt: timestamp("picked_up_at"),
  inTransitAt: timestamp("in_transit_at"),
  completedAt: timestamp("completed_at"),
  cancelledAt: timestamp("cancelled_at"),
});

export const platformSettings = pgTable("platform_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPlatformSettingSchema = createInsertSchema(platformSettings).omit({ id: true, updatedAt: true });
export type InsertPlatformSetting = z.infer<typeof insertPlatformSettingSchema>;
export type PlatformSetting = typeof platformSettings.$inferSelect;

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  moveId: integer("move_id").notNull().references(() => moves.id),
  reviewerId: integer("reviewer_id").notNull().references(() => profiles.id),
  targetId: integer("target_id").notNull().references(() => profiles.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
});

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

export const countriesRelations = relations(countries, ({ many }) => ({
  cities: many(cities),
  pricingRules: many(pricingRules),
}));

export const citiesRelations = relations(cities, ({ one }) => ({
  country: one(countries, {
    fields: [cities.countryId],
    references: [countries.id],
  }),
}));

export const pricingRulesRelations = relations(pricingRules, ({ one }) => ({
  country: one(countries, {
    fields: [pricingRules.countryId],
    references: [countries.id],
  }),
  city: one(cities, {
    fields: [pricingRules.cityId],
    references: [cities.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  move: one(moves, {
    fields: [payments.moveId],
    references: [moves.id],
  }),
}));

export const financialTransactionTypeEnum = pgEnum("financial_transaction_type", ["deposit", "withdrawal", "transfer", "commission", "refund", "adjustment"]);
export const financialTransactionStatusEnum = pgEnum("financial_transaction_status", ["pending", "processing", "completed", "failed", "cancelled"]);

export const financialTransactions = pgTable("financial_transactions", {
  id: serial("id").primaryKey(),
  type: financialTransactionTypeEnum("type").notNull(),
  status: financialTransactionStatusEnum("status").default("pending").notNull(),
  amount: integer("amount").notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("BRL"),
  description: text("description"),
  fromAccountId: varchar("from_account_id"),
  toAccountId: varchar("to_account_id"),
  moveId: integer("move_id").references(() => moves.id),
  reference: text("reference"),
  bankDetails: jsonb("bank_details").$type<Record<string, any>>(),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
});

export const withdrawalRequests = pgTable("withdrawal_requests", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("BRL"),
  status: financialTransactionStatusEnum("status").default("pending").notNull(),
  bankName: text("bank_name"),
  bankAgency: text("bank_agency"),
  bankAccount: text("bank_account"),
  pixKey: text("pix_key"),
  notes: text("notes"),
  processedBy: varchar("processed_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
});

export const insertFinancialTransactionSchema = createInsertSchema(financialTransactions).omit({ id: true, createdAt: true });
export type FinancialTransaction = typeof financialTransactions.$inferSelect;
export type InsertFinancialTransaction = z.infer<typeof insertFinancialTransactionSchema>;

export const insertWithdrawalRequestSchema = createInsertSchema(withdrawalRequests).omit({ id: true, createdAt: true });
export type WithdrawalRequest = typeof withdrawalRequests.$inferSelect;
export type InsertWithdrawalRequest = z.infer<typeof insertWithdrawalRequestSchema>;

export const ULTRA_ADMIN_EMAIL = "mario@bnmgrp.com";
export const MAX_ULTRA_ADMINS = 2;

export const insertVehicleTypeSchema = createInsertSchema(vehicleTypes).omit({ id: true });
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertMoveSchema = createInsertSchema(moves).omit({ id: true, createdAt: true, status: true, driverId: true, acceptedAt: true, completedAt: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true, createdAt: true });
export const insertCountrySchema = createInsertSchema(countries).omit({ id: true, createdAt: true });
export const insertCitySchema = createInsertSchema(cities).omit({ id: true, createdAt: true });
export const insertPricingRuleSchema = createInsertSchema(pricingRules).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertInvitationSchema = createInsertSchema(invitations).omit({ id: true, createdAt: true });

export type VehicleType = typeof vehicleTypes.$inferSelect;
export type InsertVehicleType = z.infer<typeof insertVehicleTypeSchema>;
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Move = typeof moves.$inferSelect;
export type InsertMove = z.infer<typeof insertMoveSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Country = typeof countries.$inferSelect;
export type InsertCountry = z.infer<typeof insertCountrySchema>;
export type City = typeof cities.$inferSelect;
export type InsertCity = z.infer<typeof insertCitySchema>;
export type PricingRule = typeof pricingRules.$inferSelect;
export type InsertPricingRule = z.infer<typeof insertPricingRuleSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = z.infer<typeof insertInvitationSchema>;

export interface PriceBreakdown {
  baseFare: number;
  distanceCost: number;
  timeCost: number;
  helpersCost: number;
  helperFeeEach: number;
  helpersCount: number;
  stairsCost: number;
  extraStopsCost: number;
  waitingCost: number;
  subtotal: number;
  peakMultiplier: number;
  nightMultiplier: number;
  total: number;
  currency: string;
  minFareApplied: boolean;
}

export type MoveWithDetails = Move & {
  customer?: Profile & { user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null } };
  driver?: Profile & { user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null } };
  vehicleType?: VehicleType;
};

export type ProfileWithUser = Profile & {
  user?: { firstName: string | null; lastName: string | null; profileImageUrl: string | null; email: string | null; emailVerified: boolean | null };
  vehicleType?: VehicleType;
};

export type CountryWithCities = Country & {
  cities?: City[];
};

export type PricingRuleWithRelations = PricingRule & {
  country?: Country;
  city?: City | null;
};
