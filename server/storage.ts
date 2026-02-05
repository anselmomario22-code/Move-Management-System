import { db } from "./db";
import { eq, and, desc, ne } from "drizzle-orm";
import { 
  users, profiles, moves, reviews,
  type User, type Profile, type Move, type Review,
  type InsertProfile, type InsertMove, type InsertReview
} from "@shared/schema";

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  createProfile(userId: string, profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile>;

  // Moves
  createMove(move: InsertMove): Promise<Move>;
  getMove(id: number): Promise<(Move & { customer?: Profile, driver?: Profile }) | undefined>;
  getMoves(filters?: { status?: string, role?: string, userId?: string }): Promise<(Move & { customer?: Profile })[]>;
  updateMove(id: number, updates: Partial<Move>): Promise<Move>;
  
  // Reviews
  createReview(review: InsertReview): Promise<Review>;
  getReviewsForTarget(targetId: number): Promise<Review[]>;
}

export class DatabaseStorage implements IStorage {
  // Profiles
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async getProfileById(id: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile;
  }

  async createProfile(userId: string, profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values({ ...profile, userId }).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  // Moves
  async createMove(move: InsertMove): Promise<Move> {
    const [newMove] = await db.insert(moves).values(move).returning();
    return newMove;
  }

  async getMove(id: number): Promise<(Move & { customer?: Profile, driver?: Profile }) | undefined> {
    const result = await db.query.moves.findFirst({
      where: eq(moves.id, id),
      with: {
        customer: true,
        driver: true
      }
    });
    return result;
  }

  async getMoves(filters?: { status?: string, role?: string, userId?: string }): Promise<(Move & { customer?: Profile })[]> {
    const conditions = [];

    if (filters?.status) {
      conditions.push(eq(moves.status, filters.status as any));
    }

    if (filters?.role === 'customer' && filters.userId) {
       // Need to find profile ID first, but for efficiency assume we pass profile ID or handle upstream
       // Here we assume filters.userId is actually the Profile ID for simplicity in this method, 
       // or we join. Let's do a join or subquery logic.
       // ACTUALLY: The caller should pass the profileId. 
       // Let's refine the interface usage in routes.
    }
    
    // Simplification: We will use Drizzle's query builder which is nicer
    return await db.query.moves.findMany({
      orderBy: [desc(moves.createdAt)],
      with: {
        customer: true
      },
      where: (moves, { eq, and, or }) => {
        const parts = [];
        if (filters?.status) parts.push(eq(moves.status, filters.status as any));
        
        // This part relies on caller passing the right ID. 
        // But wait, the interface says userId (string).
        // I need to look up the profile first if I want to filter by user.
        return and(...parts);
      }
    });
  }

  // Explicit method for better type safety and logic
  async getMovesByProfile(profileId: number, role: 'customer' | 'driver' | 'admin'): Promise<(Move & { customer?: Profile })[]> {
    if (role === 'admin') {
      return this.getMoves(); // Return all
    }

    if (role === 'customer') {
      return await db.query.moves.findMany({
        where: eq(moves.customerId, profileId),
        orderBy: [desc(moves.createdAt)],
        with: { customer: true }
      });
    }

    if (role === 'driver') {
      // Drivers see their own jobs OR open jobs
      return await db.query.moves.findMany({
        where: (table, { eq, or, and }) => or(
          eq(table.driverId, profileId),
          and(eq(table.status, 'open'))
        ),
        orderBy: [desc(moves.createdAt)],
        with: { customer: true }
      });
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

  // Reviews
  async createReview(review: InsertReview): Promise<Review> {
    const [newReview] = await db.insert(reviews).values(review).returning();
    return newReview;
  }

  async getReviewsForTarget(targetId: number): Promise<Review[]> {
    return await db.select().from(reviews).where(eq(reviews.targetId, targetId));
  }
}

export const storage = new DatabaseStorage();
