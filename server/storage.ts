import { db } from "./db";
import { eq, and, desc, or, sql } from "drizzle-orm";
import { 
  users, profiles, moves, reviews, vehicleTypes,
  type User, type Profile, type Move, type Review, type VehicleType,
  type InsertProfile, type InsertMove, type InsertReview, type MoveWithDetails, type ProfileWithUser
} from "@shared/schema";

export interface IStorage {
  // Vehicle Types
  getVehicleTypes(): Promise<VehicleType[]>;
  getVehicleType(id: number): Promise<VehicleType | undefined>;
  
  // Profiles
  getProfile(userId: string): Promise<ProfileWithUser | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  createProfile(userId: string, profile: Partial<InsertProfile>): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile>;
  toggleAvailability(userId: string): Promise<Profile>;

  // Moves
  createMove(move: InsertMove): Promise<Move>;
  getMove(id: number): Promise<MoveWithDetails | undefined>;
  getMovesByProfile(profileId: number, role: 'customer' | 'driver' | 'admin'): Promise<MoveWithDetails[]>;
  getCompletedDriverMoves(driverId: number): Promise<MoveWithDetails[]>;
  updateMove(id: number, updates: Partial<Move>): Promise<Move>;
  
  // Stats
  getDashboardStats(): Promise<{
    totalMoves: number;
    activeMoves: number;
    completedMoves: number;
    totalDrivers: number;
    totalCustomers: number;
    revenue: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Vehicle Types
  async getVehicleTypes(): Promise<VehicleType[]> {
    return await db.select().from(vehicleTypes);
  }

  async getVehicleType(id: number): Promise<VehicleType | undefined> {
    const [vt] = await db.select().from(vehicleTypes).where(eq(vehicleTypes.id, id));
    return vt;
  }

  // Profiles
  async getProfile(userId: string): Promise<ProfileWithUser | undefined> {
    const result = await db.query.profiles.findFirst({
      where: eq(profiles.userId, userId),
      with: {
        user: true,
        vehicleType: true,
      }
    });
    return result as ProfileWithUser | undefined;
  }

  async getProfileById(id: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile;
  }

  async createProfile(userId: string, profile: Partial<InsertProfile>): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values({ 
      ...profile, 
      userId,
      role: profile.role || 'customer'
    }).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  async toggleAvailability(userId: string): Promise<Profile> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error("Profile not found");
    
    const [updated] = await db.update(profiles)
      .set({ isAvailable: !profile.isAvailable })
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  // Moves
  async createMove(move: InsertMove): Promise<Move> {
    const [newMove] = await db.insert(moves).values({
      ...move,
      status: 'pending', // Explicitly set status to pending
    }).returning();
    return newMove;
  }

  async getMove(id: number): Promise<MoveWithDetails | undefined> {
    const result = await db.query.moves.findFirst({
      where: eq(moves.id, id),
      with: {
        customer: {
          with: { user: true }
        },
        driver: {
          with: { user: true }
        },
        vehicleType: true
      }
    });
    return result as MoveWithDetails | undefined;
  }

  async getMovesByProfile(profileId: number, role: 'customer' | 'driver' | 'admin'): Promise<MoveWithDetails[]> {
    if (role === 'admin') {
      const result = await db.query.moves.findMany({
        orderBy: [desc(moves.createdAt)],
        with: {
          customer: { with: { user: true } },
          driver: { with: { user: true } },
          vehicleType: true
        }
      });
      return result as MoveWithDetails[];
    }

    if (role === 'customer') {
      const result = await db.query.moves.findMany({
        where: eq(moves.customerId, profileId),
        orderBy: [desc(moves.createdAt)],
        with: {
          customer: { with: { user: true } },
          driver: { with: { user: true } },
          vehicleType: true
        }
      });
      return result as MoveWithDetails[];
    }

    if (role === 'driver') {
      const result = await db.query.moves.findMany({
        where: or(
          eq(moves.driverId, profileId),
          eq(moves.status, 'pending')
        ),
        orderBy: [desc(moves.createdAt)],
        with: {
          customer: { with: { user: true } },
          driver: { with: { user: true } },
          vehicleType: true
        }
      });
      return result as MoveWithDetails[];
    }

    return [];
  }

  async updateMove(id: number, updates: Partial<Move>): Promise<Move> {
    const [updated] = await db.update(moves)
      .set(updates)
      .where(eq(moves.id, id))
      .returning();
    return updated;
  }

  async getCompletedDriverMoves(driverId: number): Promise<MoveWithDetails[]> {
    const result = await db.query.moves.findMany({
      where: and(
        eq(moves.driverId, driverId),
        eq(moves.status, 'completed')
      ),
      orderBy: [desc(moves.completedAt)],
      with: {
        customer: { with: { user: true } },
        driver: { with: { user: true } },
        vehicleType: true
      }
    });
    return result as MoveWithDetails[];
  }

  // Stats
  async getDashboardStats() {
    const [totalMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves);
    const [activeMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      or(eq(moves.status, 'pending'), eq(moves.status, 'accepted'), eq(moves.status, 'in_progress'))
    );
    const [completedMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(eq(moves.status, 'completed'));
    const [driversResult] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(eq(profiles.role, 'driver'));
    const [customersResult] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(eq(profiles.role, 'customer'));
    const [revenueResult] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(eq(moves.status, 'completed'));

    return {
      totalMoves: Number(totalMovesResult?.count || 0),
      activeMoves: Number(activeMovesResult?.count || 0),
      completedMoves: Number(completedMovesResult?.count || 0),
      totalDrivers: Number(driversResult?.count || 0),
      totalCustomers: Number(customersResult?.count || 0),
      revenue: Number(revenueResult?.sum || 0),
    };
  }
}

export const storage = new DatabaseStorage();
