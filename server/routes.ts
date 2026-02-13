import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

function zodToValidationError(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid request",
    field: err.errors[0]?.path?.join("."),
  };
}

async function seedIfEmpty() {
  const existing = await storage.getAccounts();
  if (existing.length > 0) return;

  // Create two users: Parent + Kid
  const parent = await storage.createUser({ displayName: "Parent" });
  const kid = await storage.createUser({ displayName: "Kid" });

  const kidAccount = await storage.createAccount({
    name: "Kid Account",
    ownerUserId: kid.id,
  });

  const parentAccount = await storage.createAccount({
    name: "Parent Account",
    ownerUserId: parent.id,
  });

  const defaultBuckets = [
    { category: "spend", name: "Everyday" },
    { category: "save", name: "Big Goal" },
    { category: "give", name: "Charity" },
  ] as const;

  let sort = 0;
  for (const b of defaultBuckets) {
    await storage.createBucket({
      accountId: kidAccount.id,
      category: b.category,
      name: b.name,
      sortOrder: sort++,
    });
  }

  sort = 0;
  for (const b of defaultBuckets) {
    await storage.createBucket({
      accountId: parentAccount.id,
      category: b.category,
      name: b.name,
      sortOrder: sort++,
    });
  }

  // Add some starter transactions for kid account
  const kidBuckets = await storage.getBucketsForAccount(kidAccount.id);
  const spend = kidBuckets.find((x) => x.category === "spend")?.id ?? null;
  const save = kidBuckets.find((x) => x.category === "save")?.id ?? null;
  const give = kidBuckets.find((x) => x.category === "give")?.id ?? null;

  await storage.createTransaction({
    accountId: kidAccount.id,
    bucketId: spend,
    amountCents: 1500,
    memo: "Weekly allowance",
  });

  await storage.createTransaction({
    accountId: kidAccount.id,
    bucketId: save,
    amountCents: 500,
    memo: "Saved for a goal",
  });

  await storage.createTransaction({
    accountId: kidAccount.id,
    bucketId: give,
    amountCents: 200,
    memo: "Donation",
  });

  await storage.createTransaction({
    accountId: kidAccount.id,
    bucketId: spend,
    amountCents: -300,
    memo: "Snack",
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await seedIfEmpty();

  // Users
  app.get(api.users.list.path, async (_req, res) => {
    const rows = await storage.getUsers();
    return res.json(rows);
  });

  app.post(api.users.create.path, async (req, res) => {
    try {
      const input = api.users.create.input.parse(req.body);
      const created = await storage.createUser(input);
      return res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  // Accounts
  app.get(api.accounts.list.path, async (_req, res) => {
    const rows = await storage.getAccounts();
    return res.json(rows);
  });

  app.post(api.accounts.create.path, async (req, res) => {
    try {
      const input = api.accounts.create.input.parse(req.body);
      const created = await storage.createAccount(input);
      return res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  app.get(api.accounts.getDashboard.path, async (req, res) => {
    const parsed = api.accounts.getDashboard.params.safeParse(req.params);
    if (!parsed.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = parsed.data.id;
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const [buckets, summary, recentTransactions] = await Promise.all([
      storage.getBucketsForAccount(accountId),
      storage.getMoneySummary(accountId),
      storage.getTransactionsForAccount(accountId, { limit: 25 }),
    ]);

    return res.json({
      account,
      buckets,
      summary,
      recentTransactions,
    });
  });

  // Buckets
  app.get(api.buckets.listForAccount.path, async (req, res) => {
    const parsed = api.buckets.listForAccount.params.safeParse(req.params);
    if (!parsed.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = parsed.data.id;
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const rows = await storage.getBucketsForAccount(accountId);
    return res.json(rows);
  });

  app.post(api.buckets.create.path, async (req, res) => {
    try {
      const input = api.buckets.create.input.parse(req.body);
      const created = await storage.createBucket(input);
      return res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  app.patch(api.buckets.update.path, async (req, res) => {
    const parsedParams = api.buckets.update.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Bucket not found" });
    }

    try {
      const updates = api.buckets.update.input.parse(req.body);
      const updated = await storage.updateBucket(parsedParams.data.id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      return res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  app.delete(api.buckets.delete.path, async (req, res) => {
    const parsedParams = api.buckets.delete.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Bucket not found" });
    }

    const ok = await storage.deleteBucket(parsedParams.data.id);
    if (!ok) {
      return res.status(404).json({ message: "Bucket not found" });
    }
    return res.status(204).send();
  });

  // Transactions
  app.get(api.transactions.listForAccount.path, async (req, res) => {
    const parsedParams = api.transactions.listForAccount.params.safeParse(
      req.params
    );
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = parsedParams.data.id;
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const parsedQuery = api.transactions.listForAccount.input?.safeParse(
      req.query
    );
    const limit =
      parsedQuery && parsedQuery.success ? parsedQuery.data?.limit : undefined;

    const rows = await storage.getTransactionsForAccount(accountId, { limit });
    return res.json(rows);
  });

  app.post(api.transactions.create.path, async (req, res) => {
    try {
      const input = api.transactions.create.input.parse(req.body);
      const created = await storage.createTransaction({
        accountId: input.accountId,
        bucketId: input.bucketId ?? null,
        amountCents: input.amountCents,
        memo: input.memo ?? "",
      });
      return res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  app.delete(api.transactions.delete.path, async (req, res) => {
    const parsedParams = api.transactions.delete.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    const ok = await storage.deleteTransaction(parsedParams.data.id);
    if (!ok) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    return res.status(204).send();
  });

  return httpServer;
}
