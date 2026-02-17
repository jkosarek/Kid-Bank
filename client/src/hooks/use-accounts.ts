import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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

export function useUpdateAccount() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      const res = await fetch(buildUrl(api.accounts.update.path, { id }), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        throw new Error("Failed to update account");
      }

      return res.json();
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: [api.accounts.list.path] });
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, id] });
      toast({
        title: "Settings saved",
        description: "Account settings have been updated.",
      });
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Error updating account",
        description: err.message,
      });
    },
  });
}

export function useApplyInterest() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(buildUrl(api.accounts.applyInterest.path, { id }), {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to apply interest");
      }

      return res.json();
    },
    onSuccess: (data, id) => {
      qc.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, id] });
      qc.invalidateQueries({ queryKey: [api.transactions.listForAccount.path, id] });
      
      if (data.applied) {
        toast({
          title: "Interest Applied!",
          description: `Added ${data.transactions.length} interest transactions.`,
        });
      } else {
        toast({
          title: "No interest to apply",
          description: "No positive balances found in Save or Give buckets.",
        });
      }
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Error applying interest",
        description: err.message,
      });
    },
  });
}
