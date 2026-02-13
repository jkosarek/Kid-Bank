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

export function useAccounts() {
  return useQuery({
    queryKey: [api.accounts.list.path],
    queryFn: async () => {
      const res = await fetch(api.accounts.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch accounts");
      return parseWithLogging(api.accounts.list.responses[200], await res.json(), "accounts.list");
    },
  });
}

export function useAccountDashboard(accountId: number) {
  return useQuery({
    queryKey: [api.accounts.getDashboard.path, accountId],
    enabled: Number.isFinite(accountId) && accountId > 0,
    queryFn: async () => {
      const url = buildUrl(api.accounts.getDashboard.path, { id: accountId });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch dashboard");
      return parseWithLogging(api.accounts.getDashboard.responses[200], await res.json(), "accounts.getDashboard.200");
    },
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.accounts.create.input>) => {
      const validated = api.accounts.create.input.parse(data);
      const res = await fetch(api.accounts.create.path, {
        method: api.accounts.create.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.accounts.create.responses[400], await res.json(), "accounts.create.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to create account");
      }

      return parseWithLogging(api.accounts.create.responses[201], await res.json(), "accounts.create.201");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [api.accounts.list.path] }),
  });
}
