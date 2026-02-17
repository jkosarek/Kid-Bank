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

export function useTransactionsForAccount(accountId: number, limit?: number) {
  return useQuery({
    queryKey: [api.transactions.listForAccount.path, accountId, limit ?? null],
    enabled: Number.isFinite(accountId) && accountId > 0,
    queryFn: async () => {
      const url = buildUrl(api.transactions.listForAccount.path, { id: accountId });
      const params = new URLSearchParams();
      if (limit) params.set("limit", String(limit));
      const finalUrl = params.toString() ? `${url}?${params}` : url;

      const res = await fetch(finalUrl, { credentials: "include" });
      if (res.status === 404) return [];
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return parseWithLogging(api.transactions.listForAccount.responses[200], await res.json(), "transactions.listForAccount.200");
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.transactions.create.input>) => {
      const validated = api.transactions.create.input.parse(data);
      const res = await fetch(api.transactions.create.path, {
        method: api.transactions.create.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.transactions.create.responses[400], await res.json(), "transactions.create.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to create transaction");
      }

      return parseWithLogging(api.transactions.create.responses[201], await res.json(), "transactions.create.201");
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: [api.transactions.listForAccount.path, created.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, created.accountId] });
    },
  });
}

export function useBulkDeleteTransactions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, accountId }: { ids: number[]; accountId: number }) => {
      const res = await fetch(api.transactions.bulkDelete.path, {
        method: api.transactions.bulkDelete.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids, accountId }),
      });
      if (!res.ok) throw new Error("Failed to delete transactions");
      return res.json() as Promise<{ deleted: number }>;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [api.transactions.listForAccount.path, vars.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, vars.accountId] });
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accountId }: { id: number; accountId: number }) => {
      const url = buildUrl(api.transactions.delete.path, { id });
      const res = await fetch(url, { method: api.transactions.delete.method, credentials: "include" });
      if (res.status === 404) {
        const err = parseWithLogging(api.transactions.delete.responses[404], await res.json(), "transactions.delete.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to delete transaction");
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: [api.transactions.listForAccount.path, vars.accountId] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, vars.accountId] });
    },
  });
}
