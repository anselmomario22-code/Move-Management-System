import { db } from "./db";
import { eq, and, desc, or, sql, like, gte, lte, inArray } from "drizzle-orm";
import { 
  users, profiles, moves, reviews, vehicleTypes,
  countries, cities, pricingRules, payments, auditLogs, invitations, platformSettings,
  financialTransactions, withdrawalRequests,
  type User, type Profile, type Move, type Review, type VehicleType,
  type InsertProfile, type InsertMove, type InsertReview, type MoveWithDetails, type ProfileWithUser,
  type Country, type InsertCountry, type City, type InsertCity,
  type PricingRule, type InsertPricingRule, type PricingRuleWithRelations, type CountryWithCities,
  type Payment, type InsertPayment, type AuditLog, type InsertAuditLog,
  type Invitation, type InsertInvitation, type PlatformSetting,
  type FinancialTransaction, type InsertFinancialTransaction,
  type WithdrawalRequest, type InsertWithdrawalRequest
} from "@shared/schema";

export interface IStorage {
  getVehicleTypes(): Promise<VehicleType[]>;
  getVehicleType(id: number): Promise<VehicleType | undefined>;
  updateVehicleType(id: number, data: Partial<{ basePrice: number; pricePerKm: number; name: string; description: string; maxWeight: number; maxVolume: string }>): Promise<VehicleType | undefined>;
  getProfile(userId: string): Promise<ProfileWithUser | undefined>;
  getProfileByRole(userId: string, role: string): Promise<ProfileWithUser | undefined>;
  getProfileById(id: number): Promise<Profile | undefined>;
  createProfile(userId: string, profile: Partial<InsertProfile>): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile>;
  updateProfileById(profileId: number, updates: Partial<InsertProfile>): Promise<Profile>;
  updateProfileByRole(userId: string, role: string, updates: Partial<InsertProfile>): Promise<Profile>;
  syncProfilePhoto(userId: string, photoUrl: string): Promise<void>;
  toggleAvailability(userId: string): Promise<Profile>;
  adminExists(): Promise<boolean>;
  getAllProfiles(): Promise<ProfileWithUser[]>;
  getDriverProfiles(): Promise<ProfileWithUser[]>;
  getDriverProfile(profileId: number): Promise<ProfileWithUser | undefined>;
  createMove(move: InsertMove): Promise<Move>;
  getMove(id: number): Promise<MoveWithDetails | undefined>;
  getMovesByProfile(profileId: number, role: 'customer' | 'driver' | 'admin'): Promise<MoveWithDetails[]>;
  getAllMoves(filters?: { status?: string; city?: string; dateFrom?: Date; dateTo?: Date }): Promise<MoveWithDetails[]>;
  getCompletedDriverMoves(driverId: number): Promise<MoveWithDetails[]>;
  updateMove(id: number, updates: Partial<Move>): Promise<Move>;
  deleteMove(id: number): Promise<void>;
  getCountries(): Promise<CountryWithCities[]>;
  getCountry(id: number): Promise<CountryWithCities | undefined>;
  createCountry(country: InsertCountry): Promise<Country>;
  updateCountry(id: number, updates: Partial<InsertCountry>): Promise<Country>;
  deleteCountry(id: number): Promise<void>;
  getCities(countryId?: number): Promise<City[]>;
  createCity(city: InsertCity): Promise<City>;
  updateCity(id: number, updates: Partial<InsertCity>): Promise<City>;
  getPricingRules(filters?: { countryId?: number; cityId?: number; vehicleType?: string }): Promise<PricingRuleWithRelations[]>;
  getPricingRule(id: number): Promise<PricingRuleWithRelations | undefined>;
  createPricingRule(rule: InsertPricingRule): Promise<PricingRule>;
  updatePricingRule(id: number, updates: Partial<InsertPricingRule>): Promise<PricingRule>;
  deletePricingRule(id: number): Promise<void>;
  getPaymentsByMove(moveId: number): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: number, updates: Partial<Payment>): Promise<Payment>;
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(limit?: number): Promise<AuditLog[]>;
  getDashboardStats(): Promise<{
    totalMoves: number;
    activeMoves: number;
    completedMoves: number;
    completedToday: number;
    totalDrivers: number;
    driversOnline: number;
    totalCustomers: number;
    revenue: number;
    failedPayments: number;
  }>;
  createInvitation(invitation: InsertInvitation): Promise<Invitation>;
  getInvitationByEmail(email: string): Promise<Invitation | undefined>;
  listInvitations(): Promise<Invitation[]>;
  updateInvitationStatus(id: number, status: string): Promise<Invitation>;
  deleteInvitation(id: number): Promise<void>;
  updateUser(userId: string, updates: Partial<{ firstName: string; lastName: string; email: string; profileImageUrl: string }>): Promise<User>;
  getProfilesByUserId(userId: string): Promise<ProfileWithUser[]>;
  deleteProfile(profileId: number): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  getSetting(key: string): Promise<PlatformSetting | undefined>;
  getSettings(): Promise<PlatformSetting[]>;
  upsertSetting(key: string, value: string, description?: string): Promise<PlatformSetting>;
  getUltraAdminCount(): Promise<number>;
  createFinancialTransaction(tx: InsertFinancialTransaction): Promise<FinancialTransaction>;
  getFinancialTransactions(filters?: { type?: string; status?: string; limit?: number }): Promise<FinancialTransaction[]>;
  getFinancialTransaction(id: number): Promise<FinancialTransaction | undefined>;
  updateFinancialTransaction(id: number, updates: Partial<FinancialTransaction>): Promise<FinancialTransaction>;
  createWithdrawalRequest(req: InsertWithdrawalRequest): Promise<WithdrawalRequest>;
  getWithdrawalRequests(filters?: { userId?: string; status?: string }): Promise<WithdrawalRequest[]>;
  updateWithdrawalRequest(id: number, updates: Partial<WithdrawalRequest>): Promise<WithdrawalRequest>;
  getFinancialSummary(): Promise<{ totalRevenue: number; totalWithdrawals: number; pendingWithdrawals: number; platformBalance: number }>;
  getCustomerStats(profileId: number): Promise<{
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalSpent: number;
    avgOrderValue: number;
    memberSince: Date | null;
    estimatedSavings: number;
  }>;
  getDriverStats(profileId: number): Promise<{
    totalJobs: number;
    activeJobs: number;
    completedJobs: number;
    totalEarnings: number;
    pendingEarnings: number;
    avgRating: number;
    totalReviews: number;
    memberSince: Date | null;
    thisMonthEarnings: number;
    thisMonthJobs: number;
    onlineStatus: boolean;
  }>;
  getStatsByApp(): Promise<{
    web_app: { users: number; customers: number; drivers: number; moves: number; revenue: number };
    customer_app: { users: number; customers: number; drivers: number; moves: number; revenue: number };
    driver_app: { users: number; customers: number; drivers: number; moves: number; revenue: number };
    totals: { users: number; customers: number; drivers: number; moves: number; revenue: number; driversOnline: number; activeMoves: number; completedToday: number; failedPayments: number };
  }>;
  getProfilesByApp(appSource: string): Promise<ProfileWithUser[]>;
}

export class DatabaseStorage implements IStorage {
  async getVehicleTypes(): Promise<VehicleType[]> {
    return await db.select().from(vehicleTypes);
  }

  async getVehicleType(id: number): Promise<VehicleType | undefined> {
    const [vt] = await db.select().from(vehicleTypes).where(eq(vehicleTypes.id, id));
    return vt;
  }

  async updateVehicleType(id: number, data: Partial<{ basePrice: number; pricePerKm: number; name: string; description: string; maxWeight: number; maxVolume: string }>): Promise<VehicleType | undefined> {
    const [updated] = await db.update(vehicleTypes).set(data).where(eq(vehicleTypes.id, id)).returning();
    return updated;
  }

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

  async getProfileByRole(userId: string, role: string): Promise<ProfileWithUser | undefined> {
    const result = await db.query.profiles.findFirst({
      where: and(eq(profiles.userId, userId), eq(profiles.role, role as any)),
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

  async updateProfileById(profileId: number, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(eq(profiles.id, profileId))
      .returning();
    return updated;
  }

  async updateProfileByRole(userId: string, role: string, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(and(eq(profiles.userId, userId), eq(profiles.role, role as any)))
      .returning();
    return updated;
  }

  async syncProfilePhoto(userId: string, photoUrl: string): Promise<void> {
    await db.update(profiles)
      .set({ profilePhotoUrl: photoUrl })
      .where(eq(profiles.userId, userId));
    await db.update(users)
      .set({ profileImageUrl: photoUrl, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async toggleAvailability(userId: string): Promise<Profile> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error("Profile not found");
    
    const driverProfile = await this.getProfileByRole(userId, 'driver');
    if (!driverProfile) throw new Error("Driver profile not found");

    const [updated] = await db.update(profiles)
      .set({ isAvailable: !driverProfile.isAvailable })
      .where(and(eq(profiles.userId, userId), eq(profiles.role, 'driver')))
      .returning();
    return updated;
  }

  async adminExists(): Promise<boolean> {
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(profiles)
      .where(eq(profiles.role, 'admin'));
    return Number(result?.count || 0) > 0;
  }

  async getAllProfiles(): Promise<ProfileWithUser[]> {
    const result = await db.query.profiles.findMany({
      with: {
        user: true,
        vehicleType: true,
      },
      orderBy: [desc(profiles.id)],
    });
    return result as ProfileWithUser[];
  }

  async getDriverProfiles(): Promise<ProfileWithUser[]> {
    const result = await db.query.profiles.findMany({
      where: or(
        eq(profiles.role, 'driver'),
        eq(profiles.canBeDriver, true),
        sql`${profiles.driverApplicationDate} IS NOT NULL`
      ),
      with: {
        user: true,
        vehicleType: true,
      },
      orderBy: [desc(profiles.id)],
    });
    return result as ProfileWithUser[];
  }

  async getDriverProfile(profileId: number): Promise<ProfileWithUser | undefined> {
    const result = await db.query.profiles.findFirst({
      where: eq(profiles.id, profileId),
      with: {
        user: true,
        vehicleType: true,
      },
    });
    return result as ProfileWithUser | undefined;
  }

  async createMove(move: InsertMove): Promise<Move> {
    const orderNumber = this.generateOrderNumber();
    const [newMove] = await db.insert(moves).values({
      ...move,
      orderNumber,
      status: 'pending',
    }).returning();
    return newMove;
  }

  private generateOrderNumber(): string {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `MV${year}${month}${day}-${random}`;
  }

  async getMove(id: number): Promise<MoveWithDetails | undefined> {
    const result = await db.query.moves.findFirst({
      where: eq(moves.id, id),
      with: {
        customer: { with: { user: true } },
        driver: { with: { user: true } },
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

  async getAllMoves(filters?: { status?: string; city?: string; dateFrom?: Date; dateTo?: Date }): Promise<MoveWithDetails[]> {
    const conditions = [];
    if (filters?.status) {
      conditions.push(eq(moves.status, filters.status as any));
    }
    if (filters?.city) {
      conditions.push(or(
        like(moves.pickupCity, `%${filters.city}%`),
        like(moves.cityName, `%${filters.city}%`)
      ));
    }
    if (filters?.dateFrom) {
      conditions.push(gte(moves.createdAt, filters.dateFrom));
    }
    if (filters?.dateTo) {
      conditions.push(lte(moves.createdAt, filters.dateTo));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const result = await db.query.moves.findMany({
      where: whereClause,
      orderBy: [desc(moves.createdAt)],
      with: {
        customer: { with: { user: true } },
        driver: { with: { user: true } },
        vehicleType: true
      }
    });
    return result as MoveWithDetails[];
  }

  async updateMove(id: number, updates: Partial<Move>): Promise<Move> {
    const [updated] = await db.update(moves)
      .set(updates)
      .where(eq(moves.id, id))
      .returning();
    return updated;
  }

  async deleteMove(id: number): Promise<void> {
    await db.delete(payments).where(eq(payments.moveId, id));
    await db.delete(reviews).where(eq(reviews.moveId, id));
    await db.delete(moves).where(eq(moves.id, id));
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

  async getCountries(): Promise<CountryWithCities[]> {
    const result = await db.query.countries.findMany({
      with: { cities: true },
      orderBy: [desc(countries.id)],
    });
    return result as CountryWithCities[];
  }

  async getCountry(id: number): Promise<CountryWithCities | undefined> {
    const result = await db.query.countries.findFirst({
      where: eq(countries.id, id),
      with: { cities: true },
    });
    return result as CountryWithCities | undefined;
  }

  async createCountry(country: InsertCountry): Promise<Country> {
    const [c] = await db.insert(countries).values({
      ...country,
      paymentProviders: country.paymentProviders as string[] || [],
    }).returning();
    return c;
  }

  async updateCountry(id: number, updates: Partial<InsertCountry>): Promise<Country> {
    const safeUpdates: any = { ...updates };
    if (updates.paymentProviders) {
      safeUpdates.paymentProviders = updates.paymentProviders as string[];
    }
    const [c] = await db.update(countries).set(safeUpdates).where(eq(countries.id, id)).returning();
    return c;
  }

  async deleteCountry(id: number): Promise<void> {
    await db.delete(cities).where(eq(cities.countryId, id));
    await db.delete(pricingRules).where(eq(pricingRules.countryId, id));
    await db.delete(countries).where(eq(countries.id, id));
  }

  async getCities(countryId?: number): Promise<City[]> {
    if (countryId) {
      return await db.select().from(cities).where(eq(cities.countryId, countryId));
    }
    return await db.select().from(cities);
  }

  async createCity(city: InsertCity): Promise<City> {
    const [c] = await db.insert(cities).values(city).returning();
    return c;
  }

  async updateCity(id: number, updates: Partial<InsertCity>): Promise<City> {
    const [c] = await db.update(cities).set(updates).where(eq(cities.id, id)).returning();
    return c;
  }

  async getPricingRules(filters?: { countryId?: number; cityId?: number; vehicleType?: string }): Promise<PricingRuleWithRelations[]> {
    const conditions = [];
    if (filters?.countryId) conditions.push(eq(pricingRules.countryId, filters.countryId));
    if (filters?.cityId) conditions.push(eq(pricingRules.cityId, filters.cityId));
    if (filters?.vehicleType) conditions.push(eq(pricingRules.vehicleType, filters.vehicleType as any));
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const result = await db.query.pricingRules.findMany({
      where: whereClause,
      with: { country: true, city: true },
      orderBy: [desc(pricingRules.id)],
    });
    return result as PricingRuleWithRelations[];
  }

  async getPricingRule(id: number): Promise<PricingRuleWithRelations | undefined> {
    const result = await db.query.pricingRules.findFirst({
      where: eq(pricingRules.id, id),
      with: { country: true, city: true },
    });
    return result as PricingRuleWithRelations | undefined;
  }

  async createPricingRule(rule: InsertPricingRule): Promise<PricingRule> {
    const [r] = await db.insert(pricingRules).values(rule).returning();
    return r;
  }

  async updatePricingRule(id: number, updates: Partial<InsertPricingRule>): Promise<PricingRule> {
    const [r] = await db.update(pricingRules).set({ ...updates, updatedAt: new Date() }).where(eq(pricingRules.id, id)).returning();
    return r;
  }

  async deletePricingRule(id: number): Promise<void> {
    await db.delete(pricingRules).where(eq(pricingRules.id, id));
  }

  async getPaymentsByMove(moveId: number): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.moveId, moveId));
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [p] = await db.insert(payments).values(payment).returning();
    return p;
  }

  async updatePayment(id: number, updates: Partial<Payment>): Promise<Payment> {
    const [p] = await db.update(payments).set({ ...updates, updatedAt: new Date() }).where(eq(payments.id, id)).returning();
    return p;
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [l] = await db.insert(auditLogs).values(log).returning();
    return l;
  }

  async getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    return await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
  }

  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves);
    const [activeMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      or(eq(moves.status, 'pending'), eq(moves.status, 'accepted'), eq(moves.status, 'in_progress'))
    );
    const [completedMovesResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(eq(moves.status, 'completed'));
    const [completedTodayResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.status, 'completed'), gte(moves.completedAt, today))
    );
    const [driversResult] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
      or(eq(profiles.role, 'driver'), eq(profiles.canBeDriver, true))
    );
    const [driversOnlineResult] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
      and(
        or(eq(profiles.role, 'driver'), eq(profiles.canBeDriver, true)),
        eq(profiles.isAvailable, true)
      )
    );
    const [customersResult] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(eq(profiles.role, 'customer'));
    const [revenueResult] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(eq(moves.status, 'completed'));
    const [failedPaymentsResult] = await db.select({ count: sql<number>`count(*)` }).from(payments).where(eq(payments.status, 'failed'));

    return {
      totalMoves: Number(totalMovesResult?.count || 0),
      activeMoves: Number(activeMovesResult?.count || 0),
      completedMoves: Number(completedMovesResult?.count || 0),
      completedToday: Number(completedTodayResult?.count || 0),
      totalDrivers: Number(driversResult?.count || 0),
      driversOnline: Number(driversOnlineResult?.count || 0),
      totalCustomers: Number(customersResult?.count || 0),
      revenue: Number(revenueResult?.sum || 0),
      failedPayments: Number(failedPaymentsResult?.count || 0),
    };
  }
  async createInvitation(invitation: InsertInvitation): Promise<Invitation> {
    const [result] = await db.insert(invitations).values(invitation).returning();
    return result;
  }

  async getInvitationByEmail(email: string): Promise<Invitation | undefined> {
    const [result] = await db.select().from(invitations)
      .where(eq(invitations.email, email.toLowerCase()))
      .limit(1);
    return result;
  }

  async listInvitations(): Promise<Invitation[]> {
    return await db.select().from(invitations).orderBy(desc(invitations.createdAt));
  }

  async updateInvitationStatus(id: number, status: string): Promise<Invitation> {
    const [result] = await db.update(invitations)
      .set({ status: status as any })
      .where(eq(invitations.id, id))
      .returning();
    return result;
  }

  async deleteInvitation(id: number): Promise<void> {
    await db.delete(invitations).where(eq(invitations.id, id));
  }

  async updateUser(userId: string, updates: Partial<{ firstName: string; lastName: string; email: string; profileImageUrl: string }>): Promise<User> {
    const [updated] = await db.update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getProfilesByUserId(userId: string): Promise<ProfileWithUser[]> {
    const result = await db.query.profiles.findMany({
      where: eq(profiles.userId, userId),
      with: {
        user: true,
        vehicleType: true,
      },
      orderBy: [desc(profiles.id)],
    });
    return result as ProfileWithUser[];
  }

  async deleteProfile(profileId: number): Promise<void> {
    const profile = await this.getProfileById(profileId);
    if (!profile) return;

    const profileMoves = await db.select().from(moves).where(
      or(eq(moves.customerId, profileId), eq(moves.driverId, profileId))
    );
    for (const move of profileMoves) {
      await db.delete(payments).where(eq(payments.moveId, move.id));
      await db.delete(reviews).where(eq(reviews.moveId, move.id));
    }
    await db.delete(moves).where(
      or(eq(moves.customerId, profileId), eq(moves.driverId, profileId))
    );
    await db.delete(reviews).where(
      or(eq(reviews.reviewerId, profileId), eq(reviews.targetId, profileId))
    );
    await db.delete(profiles).where(eq(profiles.id, profileId));
  }

  async deleteUser(userId: string): Promise<void> {
    const profile = await this.getProfile(userId);
    if (profile) {
      const profileMoves = await db.select().from(moves).where(
        or(eq(moves.customerId, profile.id), eq(moves.driverId, profile.id))
      );
      for (const move of profileMoves) {
        await db.delete(payments).where(eq(payments.moveId, move.id));
        await db.delete(reviews).where(eq(reviews.moveId, move.id));
      }
      await db.delete(moves).where(
        or(eq(moves.customerId, profile.id), eq(moves.driverId, profile.id))
      );
      await db.delete(reviews).where(
        or(eq(reviews.reviewerId, profile.id), eq(reviews.targetId, profile.id))
      );
      await db.delete(profiles).where(eq(profiles.userId, userId));
    }
    await db.delete(auditLogs).where(eq(auditLogs.userId, userId));
    await db.delete(invitations).where(eq(invitations.invitedByUserId, userId));
    await db.delete(users).where(eq(users.id, userId));
  }

  async getSetting(key: string): Promise<PlatformSetting | undefined> {
    const result = await db.select().from(platformSettings).where(eq(platformSettings.key, key));
    return result[0];
  }

  async getSettings(): Promise<PlatformSetting[]> {
    return await db.select().from(platformSettings);
  }

  async upsertSetting(key: string, value: string, description?: string): Promise<PlatformSetting> {
    const existing = await this.getSetting(key);
    if (existing) {
      const [updated] = await db.update(platformSettings)
        .set({ value, updatedAt: new Date(), ...(description ? { description } : {}) })
        .where(eq(platformSettings.key, key))
        .returning();
      return updated;
    }
    const [created] = await db.insert(platformSettings)
      .values({ key, value, description })
      .returning();
    return created;
  }
  async getUltraAdminCount(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(profiles)
      .where(and(eq(profiles.role, 'admin'), eq(profiles.adminLevel, 'ultra')));
    return Number(result?.count || 0);
  }

  async createFinancialTransaction(tx: InsertFinancialTransaction): Promise<FinancialTransaction> {
    const [result] = await db.insert(financialTransactions).values(tx).returning();
    return result;
  }

  async getFinancialTransactions(filters?: { type?: string; status?: string; limit?: number }): Promise<FinancialTransaction[]> {
    const conditions = [];
    if (filters?.type) conditions.push(eq(financialTransactions.type, filters.type as any));
    if (filters?.status) conditions.push(eq(financialTransactions.status, filters.status as any));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return await db.select().from(financialTransactions)
      .where(whereClause)
      .orderBy(desc(financialTransactions.createdAt))
      .limit(filters?.limit || 100);
  }

  async getFinancialTransaction(id: number): Promise<FinancialTransaction | undefined> {
    const [result] = await db.select().from(financialTransactions).where(eq(financialTransactions.id, id));
    return result;
  }

  async updateFinancialTransaction(id: number, updates: Partial<FinancialTransaction>): Promise<FinancialTransaction> {
    const [result] = await db.update(financialTransactions).set(updates).where(eq(financialTransactions.id, id)).returning();
    return result;
  }

  async createWithdrawalRequest(req: InsertWithdrawalRequest): Promise<WithdrawalRequest> {
    const [result] = await db.insert(withdrawalRequests).values(req).returning();
    return result;
  }

  async getWithdrawalRequests(filters?: { userId?: string; status?: string }): Promise<WithdrawalRequest[]> {
    const conditions = [];
    if (filters?.userId) conditions.push(eq(withdrawalRequests.userId, filters.userId));
    if (filters?.status) conditions.push(eq(withdrawalRequests.status, filters.status as any));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return await db.select().from(withdrawalRequests)
      .where(whereClause)
      .orderBy(desc(withdrawalRequests.createdAt));
  }

  async updateWithdrawalRequest(id: number, updates: Partial<WithdrawalRequest>): Promise<WithdrawalRequest> {
    const [result] = await db.update(withdrawalRequests).set(updates).where(eq(withdrawalRequests.id, id)).returning();
    return result;
  }

  async getFinancialSummary(): Promise<{ totalRevenue: number; totalWithdrawals: number; pendingWithdrawals: number; platformBalance: number }> {
    const [revenueResult] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(eq(moves.status, 'completed'));
    const [withdrawnResult] = await db.select({ sum: sql<number>`coalesce(sum(amount), 0)` }).from(withdrawalRequests).where(eq(withdrawalRequests.status, 'completed'));
    const [pendingResult] = await db.select({ sum: sql<number>`coalesce(sum(amount), 0)` }).from(withdrawalRequests).where(eq(withdrawalRequests.status, 'pending'));

    const totalRevenue = Number(revenueResult?.sum || 0);
    const totalWithdrawals = Number(withdrawnResult?.sum || 0);
    const pendingWithdrawals = Number(pendingResult?.sum || 0);

    return {
      totalRevenue,
      totalWithdrawals,
      pendingWithdrawals,
      platformBalance: totalRevenue - totalWithdrawals,
    };
  }

  async getCustomerStats(profileId: number) {
    const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(eq(moves.customerId, profileId));
    const [activeResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.customerId, profileId), or(eq(moves.status, 'pending'), eq(moves.status, 'accepted'), eq(moves.status, 'in_progress')))
    );
    const [completedResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.customerId, profileId), eq(moves.status, 'completed'))
    );
    const [cancelledResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.customerId, profileId), eq(moves.status, 'cancelled'))
    );
    const [spentResult] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(
      and(eq(moves.customerId, profileId), eq(moves.status, 'completed'))
    );

    const totalOrders = Number(totalResult?.count || 0);
    const totalSpent = Number(spentResult?.sum || 0);
    const avgOrderValue = totalOrders > 0 ? Math.round(totalSpent / totalOrders) : 0;
    const estimatedSavings = Math.round(totalSpent * 0.15);

    const profile = await this.getProfileById(profileId);

    return {
      totalOrders,
      activeOrders: Number(activeResult?.count || 0),
      completedOrders: Number(completedResult?.count || 0),
      cancelledOrders: Number(cancelledResult?.count || 0),
      totalSpent,
      avgOrderValue,
      memberSince: profile?.createdAt || null,
      estimatedSavings,
    };
  }

  async getDriverStats(profileId: number) {
    const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(eq(moves.driverId, profileId));
    const [activeResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.driverId, profileId), or(eq(moves.status, 'accepted'), eq(moves.status, 'in_progress')))
    );
    const [completedResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.driverId, profileId), eq(moves.status, 'completed'))
    );

    const profile = await this.getProfileById(profileId);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [monthEarningsResult] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(
      and(eq(moves.driverId, profileId), eq(moves.status, 'completed'), gte(moves.completedAt, monthStart))
    );
    const [monthJobsResult] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.driverId, profileId), eq(moves.status, 'completed'), gte(moves.completedAt, monthStart))
    );

    const [reviewsResult] = await db.select({ 
      count: sql<number>`count(*)`,
      avg: sql<number>`coalesce(avg(rating), 0)` 
    }).from(reviews).where(eq(reviews.driverId, profileId));

    return {
      totalJobs: Number(totalResult?.count || 0),
      activeJobs: Number(activeResult?.count || 0),
      completedJobs: Number(completedResult?.count || 0),
      totalEarnings: Number(profile?.totalEarnings || 0),
      pendingEarnings: Number(profile?.pendingEarnings || 0),
      avgRating: Number(reviewsResult?.avg || profile?.rating || 5.0),
      totalReviews: Number(reviewsResult?.count || 0),
      memberSince: profile?.createdAt || null,
      thisMonthEarnings: Math.round(Number(monthEarningsResult?.sum || 0) * 0.8),
      thisMonthJobs: Number(monthJobsResult?.count || 0),
      onlineStatus: profile?.isAvailable || false,
    };
  }

  async getStatsByApp() {
    const appSources = ['web_app', 'customer_app', 'driver_app'] as const;
    const result: any = {};

    for (const source of appSources) {
      const [usersCount] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(eq(profiles.registeredFrom, source));
      const [customersCount] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
        and(eq(profiles.registeredFrom, source), eq(profiles.role, 'customer'))
      );
      const [driversCount] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
        and(eq(profiles.registeredFrom, source), or(eq(profiles.role, 'driver'), eq(profiles.canBeDriver, true)))
      );

      const profileIds = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.registeredFrom, source));
      const ids = profileIds.map(p => p.id);

      let movesCount = 0;
      let revenue = 0;
      if (ids.length > 0) {
        const [mc] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(inArray(moves.customerId, ids));
        const [rev] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(
          and(inArray(moves.customerId, ids), eq(moves.status, 'completed'))
        );
        movesCount = Number(mc?.count || 0);
        revenue = Number(rev?.sum || 0);
      }

      result[source] = {
        users: Number(usersCount?.count || 0),
        customers: Number(customersCount?.count || 0),
        drivers: Number(driversCount?.count || 0),
        moves: movesCount,
        revenue,
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(profiles);
    const [totalCustomers] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(eq(profiles.role, 'customer'));
    const [totalDrivers] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
      or(eq(profiles.role, 'driver'), eq(profiles.canBeDriver, true))
    );
    const [totalMoves] = await db.select({ count: sql<number>`count(*)` }).from(moves);
    const [totalRevenue] = await db.select({ sum: sql<number>`coalesce(sum(price), 0)` }).from(moves).where(eq(moves.status, 'completed'));
    const [driversOnline] = await db.select({ count: sql<number>`count(*)` }).from(profiles).where(
      and(or(eq(profiles.role, 'driver'), eq(profiles.canBeDriver, true)), eq(profiles.isAvailable, true))
    );
    const [activeMoves] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      or(eq(moves.status, 'pending'), eq(moves.status, 'accepted'), eq(moves.status, 'in_progress'))
    );
    const [completedToday] = await db.select({ count: sql<number>`count(*)` }).from(moves).where(
      and(eq(moves.status, 'completed'), gte(moves.completedAt, today))
    );
    const [failedPayments] = await db.select({ count: sql<number>`count(*)` }).from(payments).where(eq(payments.status, 'failed'));

    result.totals = {
      users: Number(totalUsers?.count || 0),
      customers: Number(totalCustomers?.count || 0),
      drivers: Number(totalDrivers?.count || 0),
      moves: Number(totalMoves?.count || 0),
      revenue: Number(totalRevenue?.sum || 0),
      driversOnline: Number(driversOnline?.count || 0),
      activeMoves: Number(activeMoves?.count || 0),
      completedToday: Number(completedToday?.count || 0),
      failedPayments: Number(failedPayments?.count || 0),
    };

    return result;
  }

  async getProfilesByApp(appSource: string): Promise<ProfileWithUser[]> {
    const result = await db.query.profiles.findMany({
      where: eq(profiles.registeredFrom, appSource as any),
      with: {
        user: true,
        vehicleType: true,
      },
      orderBy: desc(profiles.createdAt),
    });
    return result as ProfileWithUser[];
  }
}

export const storage = new DatabaseStorage();
