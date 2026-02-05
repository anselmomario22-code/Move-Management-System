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
  // Vehicle Types
  vehicleTypes: {
    list: {
      method: 'GET' as const,
      path: '/api/vehicle-types',
      responses: {
        200: z.array(z.custom<typeof vehicleTypes.$inferSelect>()),
      },
    },
  },

  // Profiles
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
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },

  // Moves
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
        requiresHelper: z.boolean().optional(),
      }),
      responses: {
        200: z.object({ 
          price: z.number(),
          breakdown: z.object({
            base: z.number(),
            distance: z.number(),
            helper: z.number(),
          })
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

  // Stats (Admin)
  stats: {
    dashboard: {
      method: 'GET' as const,
      path: '/api/stats/dashboard',
      responses: {
        200: z.object({
          totalMoves: z.number(),
          activeMoves: z.number(),
          completedMoves: z.number(),
          totalDrivers: z.number(),
          totalCustomers: z.number(),
          revenue: z.number(),
        }),
      },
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
