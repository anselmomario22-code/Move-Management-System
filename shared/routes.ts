import { z } from 'zod';
import { insertMoveSchema, insertProfileSchema, insertReviewSchema, moves, profiles, reviews } from './schema';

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
};

export const api = {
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
      input: insertProfileSchema.pick({ role: true, phone: true, bio: true, vehicleType: true }),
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
    }
  },

  // Moves
  moves: {
    list: {
      method: 'GET' as const,
      path: '/api/moves',
      input: z.object({
        status: z.enum(['open', 'accepted', 'in_progress', 'completed', 'cancelled']).optional(),
        role: z.enum(['customer', 'driver', 'admin']).optional(), // filter by my role
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof moves.$inferSelect & { customer?: typeof profiles.$inferSelect }>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/moves/:id',
      responses: {
        200: z.custom<typeof moves.$inferSelect & { customer?: typeof profiles.$inferSelect, driver?: typeof profiles.$inferSelect }>(),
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
