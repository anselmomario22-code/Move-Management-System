import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Import Auth models
export * from "./models/auth";
import { users } from "./models/auth";

// Enums
export const roleEnum = pgEnum("role", ["customer", "driver", "admin"]);
export const moveStatusEnum = pgEnum("move_status", ["open", "accepted", "in_progress", "completed", "cancelled"]);

// Profiles (Extends User)
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: roleEnum("role").default("customer").notNull(),
  phone: text("phone"),
  bio: text("bio"), // For drivers
  vehicleType: text("vehicle_type"), // For drivers: Van, Truck, Car
  rating: integer("rating").default(5), // Aggregate rating
});

// Moves
export const moves = pgTable("moves", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => profiles.id),
  driverId: integer("driver_id").references(() => profiles.id), // Nullable until accepted
  
  // Locations
  pickupAddress: text("pickup_address").notNull(),
  dropoffAddress: text("dropoff_address").notNull(),
  
  // Details
  date: timestamp("date").notNull(),
  items: jsonb("items").$type<{name: string, quantity: number}[]>(), // Simple inventory
  status: moveStatusEnum("status").default("open").notNull(),
  price: integer("price").notNull(), // In cents
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Reviews
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  moveId: integer("move_id").notNull().references(() => moves.id),
  reviewerId: integer("reviewer_id").notNull().references(() => profiles.id),
  targetId: integer("target_id").notNull().references(() => profiles.id), // Driver being reviewed or Customer
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const profilesRelations = relations(profiles, ({ one, many }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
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
}));

// Schemas
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertMoveSchema = createInsertSchema(moves).omit({ id: true, createdAt: true, status: true, driverId: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true, createdAt: true });

// Types
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Move = typeof moves.$inferSelect;
export type InsertMove = z.infer<typeof insertMoveSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
