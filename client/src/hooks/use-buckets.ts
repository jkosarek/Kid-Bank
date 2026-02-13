import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useBucketsForAccount(accountId: number) {
  return useQuery({
    queryKey: [api.buckets.listForAccount.path, accountId],
    enabled: Number.isFinite(accountId) && accountId > 0,
    queryFn: async () => {
      const url = buildUrl(api.buckets.listForAccount.path, { id: accountId });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return [];
      if (!res.ok) throw new Error("Failed to fetch buckets");
      return parseWithLogging(api.buckets.listForAccount.responses[200], await res.json(), "buckets.listForAccount.200");
    },
  });
}

export function useCreateBucket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.buckets.create.input>) => {
      const validated = api.buckets.create.input.parse(data);
      const res = await fetch(api.buckets.create.path, {
        method: api.buckets.create.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.buckets.create.responses[400], await res.json(), "buckets.create.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to create bucket");
      }

      return parseWithLogging(api.buckets.create.responses[201], await res.json(), "buckets.create.201");
    },
    onSuccess: (_created, vars) => {
      qc.invalidateQueries({ queryKey: [api.buckets.listForAccount.path, vars.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, vars.accountId] });
    },
  });
}

export function useUpdateBucket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: { id: number } & z.infer<typeof api.buckets.update.input>) => {
      const validated = api.buckets.update.input.parse(updates);
      const url = buildUrl(api.buckets.update.path, { id });
      const res = await fetch(url, {
        method: api.buckets.update.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.buckets.update.responses[400], await res.json(), "buckets.update.400");
          throw new Error(err.message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.buckets.update.responses[404], await res.json(), "buckets.update.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to update bucket");
      }

      return parseWithLogging(api.buckets.update.responses[200], await res.json(), "buckets.update.200");
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: [api.buckets.listForAccount.path, updated.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, updated.accountId] });
    },
  });
}

export function useDeleteBucket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accountId }: { id: number; accountId: number }) => {
      const url = buildUrl(api.buckets.delete.path, { id });
      const res = await fetch(url, { method: api.buckets.delete.method, credentials: "include" });

      if (res.status === 404) {
        const err = parseWithLogging(api.buckets.delete.responses[404], await res.json(), "buckets.delete.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to delete bucket");
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [api.buckets.listForAccount.path, vars.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, vars.accountId] });
    },
  });
}
