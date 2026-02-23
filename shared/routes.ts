import { z } from 'zod';
import { insertMoveSchema, insertProfileSchema, moves, profiles, vehicleTypes } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
};

export const api = {
  users: {
    me: {
      method: 'GET' as const,
      path: '/api/auth/user',
      responses: {
        200: z.any(),
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/users/me',
      input: z.object({
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        email: z.string().email().optional(),
        profileImageUrl: z.string().optional(),
      }),
      responses: {
        200: z.any(),
      },
    },
    deleteAccount: {
      method: 'DELETE' as const,
      path: '/api/users/me',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
  },

  vehicleTypes: {
    list: {
      method: 'GET' as const,
      path: '/api/vehicle-types',
      responses: {
        200: z.array(z.custom<typeof vehicleTypes.$inferSelect>()),
      },
    },
  },

  profiles: {
    me: {
      method: 'GET' as const,
      path: '/api/profiles/me',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/profiles',
      input: insertProfileSchema.pick({ role: true, phone: true, bio: true, vehicleTypeId: true, licensePlate: true }),
      responses: {
        201: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/profiles/me',
      input: insertProfileSchema.partial(),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
      },
    },
    toggleAvailability: {
      method: 'POST' as const,
      path: '/api/profiles/toggle-availability',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
      },
    },
    uploadDocuments: {
      method: 'PATCH' as const,
      path: '/api/profiles/documents',
      input: z.object({
        driverLicenseUrl: z.string().optional(),
        vehicleRegistrationUrl: z.string().optional(),
        insuranceUrl: z.string().optional(),
        profilePhotoUrl: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    earnings: {
      method: 'GET' as const,
      path: '/api/profiles/earnings',
      responses: {
        200: z.object({
          totalEarnings: z.number(),
          pendingEarnings: z.number(),
          withdrawnEarnings: z.number(),
          recentMoves: z.array(z.custom<typeof moves.$inferSelect>()),
        }),
      },
    },
    switchRole: {
      method: 'POST' as const,
      path: '/api/profiles/switch-role',
      input: z.object({
        activeRole: z.enum(['customer', 'driver']),
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        403: errorSchemas.forbidden,
      },
    },
    applyAsDriver: {
      method: 'POST' as const,
      path: '/api/profiles/apply-driver',
      input: z.object({
        vehicleTypeId: z.number(),
        licensePlate: z.string(),
        driverLicenseUrl: z.string().optional(),
        vehicleRegistrationUrl: z.string().optional(),
        insuranceUrl: z.string().optional(),
        profilePhotoUrl: z.string().optional(),
        vehicleModel: z.string().optional(),
        vehicleYear: z.string().optional(),
        vehicleColor: z.string().optional(),
        driverLicenseNumber: z.string().optional(),
        driverLicenseExpiry: z.string().optional(),
        emergencyContactName: z.string().optional(),
        emergencyContactPhone: z.string().optional(),
        phone: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        address: z.string().optional(),
        cpf: z.string().optional(),
        dateOfBirth: z.string().optional(),
        bio: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },

  moves: {
    list: {
      method: 'GET' as const,
      path: '/api/moves',
      input: z.object({
        status: z.enum(['pending', 'accepted', 'in_progress', 'completed', 'cancelled']).optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof moves.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/moves/:id',
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/moves',
      input: insertMoveSchema,
      responses: {
        201: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    calculatePrice: {
      method: 'POST' as const,
      path: '/api/moves/calculate-price',
      input: z.object({
        vehicleTypeId: z.number(),
        distanceKm: z.number().optional(),
        durationMin: z.number().optional(),
        requiresHelper: z.boolean().optional(),
        helpersCount: z.number().optional(),
        floorsCount: z.number().optional(),
        extraStopsCount: z.number().optional(),
        waitingMinutes: z.number().optional(),
        scheduledDate: z.string().optional(),
      }),
      responses: {
        200: z.object({ 
          price: z.number(),
          breakdown: z.any(),
          currency: z.string(),
        }),
      },
    },
    accept: {
      method: 'POST' as const,
      path: '/api/moves/:id/accept',
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/moves/:id/status',
      input: z.object({ status: z.enum(['in_progress', 'completed', 'cancelled']) }),
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateDriverLocation: {
      method: 'PATCH' as const,
      path: '/api/moves/:id/driver-location',
      input: z.object({ 
        lat: z.number(),
        lng: z.number(),
      }),
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    submitProofOfDelivery: {
      method: 'PATCH' as const,
      path: '/api/moves/:id/proof-of-delivery',
      input: z.object({
        proofPhotoUrl: z.string().optional(),
        signatureUrl: z.string().optional(),
        deliveryNotes: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    cancel: {
      method: 'POST' as const,
      path: '/api/moves/:id/cancel',
      responses: {
        200: z.custom<typeof moves.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },

  payments: {
    create: {
      method: 'POST' as const,
      path: '/api/moves/:id/pay',
      input: z.object({
        method: z.enum(['pix', 'card', 'cash']),
      }),
      responses: {
        200: z.object({
          payment: z.any(),
          pixCode: z.string().optional(),
          clientSecret: z.string().optional(),
        }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    status: {
      method: 'GET' as const,
      path: '/api/moves/:id/payment',
      responses: {
        200: z.object({
          payments: z.array(z.any()),
          paymentStatus: z.string(),
        }),
        404: errorSchemas.notFound,
      },
    },
    confirm: {
      method: 'POST' as const,
      path: '/api/payments/:id/confirm',
      responses: {
        200: z.object({ payment: z.any() }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },

  stats: {
    dashboard: {
      method: 'GET' as const,
      path: '/api/stats/dashboard',
      responses: {
        200: z.object({
          totalMoves: z.number(),
          activeMoves: z.number(),
          completedMoves: z.number(),
          completedToday: z.number(),
          totalDrivers: z.number(),
          driversOnline: z.number(),
          totalCustomers: z.number(),
          revenue: z.number(),
          failedPayments: z.number(),
        }),
      },
    },
  },

  admin: {
    bootstrap: {
      method: 'POST' as const,
      path: '/api/admin/bootstrap',
      input: z.object({ secret: z.string() }),
      responses: {
        200: z.object({ message: z.string() }),
        400: errorSchemas.validation,
        403: errorSchemas.forbidden,
      },
    },
    shipments: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/shipments',
        responses: { 200: z.array(z.any()) },
      },
      get: {
        method: 'GET' as const,
        path: '/api/admin/shipments/:id',
        responses: { 200: z.any() },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/shipments/:id',
        input: z.object({
          status: z.string().optional(),
          driverId: z.number().optional(),
          cancellationReason: z.string().optional(),
          pickupAddress: z.string().optional(),
          dropoffAddress: z.string().optional(),
          price: z.number().optional(),
          deliveryNotes: z.string().optional(),
          description: z.string().optional(),
        }),
        responses: { 200: z.any() },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/admin/shipments/:id',
        responses: { 200: z.object({ message: z.string() }) },
      },
    },
    profiles: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/profiles',
        responses: { 200: z.array(z.any()) },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/profiles/:userId',
        input: z.object({
          role: z.enum(['customer', 'driver', 'admin']).optional(),
          canBeDriver: z.boolean().optional(),
          verificationStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
          verificationNotes: z.string().optional(),
        }),
        responses: { 200: z.any() },
      },
    },
    drivers: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/drivers',
        responses: { 200: z.array(z.any()) },
      },
      get: {
        method: 'GET' as const,
        path: '/api/admin/drivers/:id',
        responses: { 200: z.any() },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/drivers/:id',
        input: z.object({
          verificationStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
          verificationNotes: z.string().optional(),
          canBeDriver: z.boolean().optional(),
          vehicleTypeId: z.number().optional(),
          licensePlate: z.string().optional(),
          vehicleModel: z.string().optional(),
          vehicleYear: z.string().optional(),
          vehicleColor: z.string().optional(),
          phone: z.string().optional(),
          isAvailable: z.boolean().optional(),
        }),
        responses: { 200: z.any() },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/admin/drivers/:id',
        responses: { 200: z.object({ message: z.string() }) },
      },
    },
    countries: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/countries',
        responses: { 200: z.array(z.any()) },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/countries',
        input: z.object({
          code: z.string(),
          name: z.string(),
          currency: z.string(),
          timezone: z.string(),
          defaultLanguage: z.string().optional(),
          isEnabled: z.boolean().optional(),
          paymentProviders: z.array(z.string()).optional(),
        }),
        responses: { 201: z.any() },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/countries/:id',
        input: z.object({
          name: z.string().optional(),
          currency: z.string().optional(),
          timezone: z.string().optional(),
          defaultLanguage: z.string().optional(),
          isEnabled: z.boolean().optional(),
          paymentProviders: z.array(z.string()).optional(),
        }),
        responses: { 200: z.any() },
      },
    },
    cities: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/cities',
        responses: { 200: z.array(z.any()) },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/cities',
        input: z.object({
          countryId: z.number(),
          name: z.string(),
          state: z.string().optional(),
          isEnabled: z.boolean().optional(),
        }),
        responses: { 201: z.any() },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/cities/:id',
        input: z.object({
          name: z.string().optional(),
          state: z.string().optional(),
          isEnabled: z.boolean().optional(),
        }),
        responses: { 200: z.any() },
      },
    },
    pricingRules: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/pricing-rules',
        responses: { 200: z.array(z.any()) },
      },
      get: {
        method: 'GET' as const,
        path: '/api/admin/pricing-rules/:id',
        responses: { 200: z.any() },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/pricing-rules',
        input: z.object({
          countryId: z.number(),
          cityId: z.number().optional().nullable(),
          vehicleType: z.string(),
          serviceType: z.string().optional(),
          baseFare: z.number(),
          perKm: z.number(),
          perMin: z.number(),
          minFare: z.number(),
          peakMultiplier: z.number().optional(),
          nightMultiplier: z.number().optional(),
          waitingFeePer10min: z.number().optional(),
          helpersFeeEach: z.number().optional(),
          extraStopFee: z.number().optional(),
          stairsFeePerFloor: z.number().optional(),
          gracePeriodMinutes: z.number().optional(),
          currency: z.string().optional(),
        }),
        responses: { 201: z.any() },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/pricing-rules/:id',
        responses: { 200: z.any() },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/admin/pricing-rules/:id',
        responses: { 200: z.object({ message: z.string() }) },
      },
      simulate: {
        method: 'POST' as const,
        path: '/api/admin/pricing-rules/simulate',
        input: z.object({
          pricingRuleId: z.number(),
          distanceKm: z.number(),
          durationMin: z.number(),
          helpersCount: z.number().optional(),
          floorsCount: z.number().optional(),
          extraStopsCount: z.number().optional(),
          waitingMinutes: z.number().optional(),
          scheduledTime: z.string().optional(),
        }),
        responses: { 200: z.any() },
      },
    },
    auditLogs: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/audit-logs',
        responses: { 200: z.array(z.any()) },
      },
    },
  },
  settings: {
    list: {
      method: 'GET' as const,
      path: '/api/settings',
      responses: { 200: z.array(z.any()) },
    },
    get: {
      method: 'GET' as const,
      path: '/api/settings/:key',
      responses: { 200: z.any() },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/admin/settings/:key',
      input: z.object({ value: z.string() }),
      responses: { 200: z.any() },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
