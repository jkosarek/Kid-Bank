import { z } from "zod";
import {
  insertUserSchema,
  insertAccountSchema,
  insertBucketSchema,
  insertTransactionSchema,
  users,
  accounts,
  buckets,
  transactions,
} from "@shared/schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

const idParam = z.object({ id: z.coerce.number().int().positive() });

export const api = {
  users: {
    list: {
      method: "GET" as const,
      path: "/api/users" as const,
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/users" as const,
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  accounts: {
    list: {
      method: "GET" as const,
      path: "/api/accounts" as const,
      responses: {
        200: z.array(z.custom<typeof accounts.$inferSelect>()),
      },
    },
    getDashboard: {
      method: "GET" as const,
      path: "/api/accounts/:id/dashboard" as const,
      params: idParam,
      responses: {
        200: z.object({
          account: z.custom<typeof accounts.$inferSelect>(),
          buckets: z.array(z.custom<typeof buckets.$inferSelect>()),
          summary: z.object({
            accountId: z.number(),
            spendCents: z.number(),
            saveCents: z.number(),
            giveCents: z.number(),
            totalCents: z.number(),
          }),
          recentTransactions: z.array(z.custom<typeof transactions.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/accounts" as const,
      input: insertAccountSchema,
      responses: {
        201: z.custom<typeof accounts.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/accounts/:id" as const,
      params: idParam,
      input: insertAccountSchema.partial(),
      responses: {
        200: z.custom<typeof accounts.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    applyInterest: {
      method: "POST" as const,
      path: "/api/accounts/:id/apply-interest" as const,
      params: idParam,
      responses: {
        200: z.object({
          applied: z.boolean(),
          transactions: z.array(z.custom<typeof transactions.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
  buckets: {
    listForAccount: {
      method: "GET" as const,
      path: "/api/accounts/:id/buckets" as const,
      params: idParam,
      responses: {
        200: z.array(z.custom<typeof buckets.$inferSelect>()),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/buckets" as const,
      input: insertBucketSchema,
      responses: {
        201: z.custom<typeof buckets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/buckets/:id" as const,
      params: idParam,
      input: insertBucketSchema.partial(),
      responses: {
        200: z.custom<typeof buckets.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/buckets/:id" as const,
      params: idParam,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  transactions: {
    listForAccount: {
      method: "GET" as const,
      path: "/api/accounts/:id/transactions" as const,
      params: idParam,
      input: z
        .object({
          limit: z.coerce.number().int().positive().max(200).optional(),
        })
        .optional(),
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/transactions" as const,
      input: insertTransactionSchema.extend({
        amountCents: z.coerce.number().int(),
        accountId: z.coerce.number().int().positive(),
        bucketId: z.coerce.number().int().positive().nullable().optional(),
      }),
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/transactions/:id" as const,
      params: idParam,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    bulkDelete: {
      method: "POST" as const,
      path: "/api/transactions/bulk-delete" as const,
      input: z.object({
        ids: z.array(z.number().int().positive()),
        accountId: z.number().int().positive(),
      }),
      responses: {
        200: z.object({ deleted: z.number() }),
        400: errorSchemas.validation,
      },
    },
    bulkUpload: {
      method: "POST" as const,
      path: "/api/accounts/:id/transactions/bulk" as const,
      params: idParam,
      input: z.object({
        transactions: z.array(z.object({
          memo: z.string(),
          spend: z.number().optional(),
          save: z.number().optional(),
          give: z.number().optional(),
        })),
      }),
      responses: {
        200: z.object({ count: z.number() }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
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
