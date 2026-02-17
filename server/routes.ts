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

  // Create users
  const parent = await storage.createUser({ displayName: "Parent" });
  const lucyUser = await storage.createUser({ displayName: "Lucy" });
  const oliviaUser = await storage.createUser({ displayName: "Olivia" });

  const lucyAccount = await storage.createAccount({
    name: "Lucy's Bank",
    ownerUserId: lucyUser.id,
  });

  const oliviaAccount = await storage.createAccount({
    name: "Olivia's Bank",
    ownerUserId: oliviaUser.id,
  });

  const defaultBuckets = [
    { category: "spend", name: "Spend" },
    { category: "save", name: "Save" },
    { category: "give", name: "Give" },
  ] as const;

  const accounts = [lucyAccount, oliviaAccount];
  for (const acc of accounts) {
    let sort = 0;
    for (const b of defaultBuckets) {
      await storage.createBucket({
        accountId: acc.id,
        category: b.category,
        name: b.name,
        sortOrder: sort++,
      });
    }
  }

  // Helper to get bucket IDs
  const getBuckets = async (accId: number) => {
    const bs = await storage.getBucketsForAccount(accId);
    return {
      spend: bs.find(b => b.category === "spend")?.id ?? null,
      save: bs.find(b => b.category === "save")?.id ?? null,
      give: bs.find(b => b.category === "give")?.id ?? null,
    };
  };

  const lucyB = await getBuckets(lucyAccount.id);
  const oliviaB = await getBuckets(oliviaAccount.id);

  // --- OLIVIA TRANSACTIONS ---
  const oliviaData = [
    { memo: "Cat Money", spend: 5000 },
    { memo: "Family Money", spend: 5000 },
    { memo: "Disney Necklace", spend: -3000 },
    { memo: "Disney Earings", spend: -2000 },
    { memo: "Allowance 12/5", spend: 500, save: 300, give: 100 },
    { memo: "Allowance 12/12", spend: 500, save: 300, give: 100 },
    { memo: "Allowance 12/21", spend: 500, save: 300, give: 100 },
    { memo: "Gift from Cindy & Papa", spend: 5000 },
    { memo: "Buy Wicked Costume", spend: -1500 },
    { memo: "Allowance 12-28", spend: 500, save: 300, give: 100 },
    { memo: "allowance 1/7", spend: 500, save: 300, give: 100 },
    { memo: "fish", spend: -2300 },
    { memo: "Allowance 1/11", spend: 300, save: 500, give: 100 },
    { memo: "allowance", spend: 300, save: 500, give: 100 },
    { memo: "wings of fire", spend: -600 },
    { memo: "allowance", spend: 300, save: 500, give: 100 },
    { memo: "allowance 1/31", spend: 300, save: 500, give: 100 },
    { memo: "interest January", save: 400, give: 100 },
    { memo: "found money", spend: 500 },
  ];

  for (const t of oliviaData) {
    if (t.spend) await storage.createTransaction({ accountId: oliviaAccount.id, bucketId: oliviaB.spend, amountCents: t.spend, memo: t.memo });
    if (t.save) await storage.createTransaction({ accountId: oliviaAccount.id, bucketId: oliviaB.save, amountCents: t.save, memo: t.memo });
    if (t.give) await storage.createTransaction({ accountId: oliviaAccount.id, bucketId: oliviaB.give, amountCents: t.give, memo: t.memo });
  }

  // --- LUCY TRANSACTIONS ---
  const lucyData = [
    { memo: "Cat Money", spend: 5000 },
    { memo: "Family Disney Money", spend: 5000 },
    { memo: "Villian Penny", spend: -100 },
    { memo: "Lightsaber", spend: -4000 },
    { memo: "Stich", spend: -2300 },
    { memo: "Allowance 12/5", spend: 100, save: 400, give: 100 },
    { memo: "Allowance 12/12", spend: 100, save: 400, give: 100 },
    { memo: "school ice cream", spend: -100 },
    { memo: "Allowance 12/21", spend: 300, save: 200, give: 100 },
    { memo: "Gift Cindy & Papa", spend: 5000 },
    { memo: "Wicked Costume", spend: -4000 },
    { memo: "Allowance 12/28", spend: 300, save: 200, give: 100 },
    { memo: "allowance 1/5", spend: 300, save: 200, give: 100 },
    { memo: "fish", spend: -2300 },
    { memo: "Allowance 1/11", spend: 200, save: 300, give: 100 },
    { memo: "allowance", spend: 200, save: 300, give: 100 },
    { memo: "allowance", spend: 200, save: 300, give: 100 },
    { memo: "allowance 1/31", spend: 200, save: 300, give: 100 },
    { memo: "interest January", save: 300, give: 100 },
  ];

  for (const t of lucyData) {
    if (t.spend) await storage.createTransaction({ accountId: lucyAccount.id, bucketId: lucyB.spend, amountCents: t.spend, memo: t.memo });
    if (t.save) await storage.createTransaction({ accountId: lucyAccount.id, bucketId: lucyB.save, amountCents: t.save, memo: t.memo });
    if (t.give) await storage.createTransaction({ accountId: lucyAccount.id, bucketId: lucyB.give, amountCents: t.give, memo: t.memo });
  }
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

  app.patch(api.accounts.update.path, async (req, res) => {
    const parsedParams = api.accounts.update.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    try {
      const updates = api.accounts.update.input.parse(req.body);
      const updated = await storage.updateAccount(parsedParams.data.id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Account not found" });
      }
      return res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  app.post(api.accounts.applyInterest.path, async (req, res) => {
    const parsedParams = api.accounts.applyInterest.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = parsedParams.data.id;
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const [buckets, summary] = await Promise.all([
      storage.getBucketsForAccount(accountId),
      storage.getMoneySummary(accountId),
    ]);

    const interestRate = parseFloat(account.interestRate || "10.0");
    const multiplier = interestRate / 100;

    const newTransactions: any[] = [];

    // Apply interest to Save and Give categories
    const saveBucket = buckets.find((b) => b.category === "save");
    if (saveBucket && summary.saveCents > 0) {
      const interestCents = Math.round(summary.saveCents * multiplier);
      if (interestCents > 0) {
        const t = await storage.createTransaction({
          accountId,
          bucketId: saveBucket.id,
          amountCents: interestCents,
          memo: `Monthly Interest (${interestRate}%)`,
        });
        newTransactions.push(t);
      }
    }

    const giveBucket = buckets.find((b) => b.category === "give");
    if (giveBucket && summary.giveCents > 0) {
      const interestCents = Math.round(summary.giveCents * multiplier);
      if (interestCents > 0) {
        const t = await storage.createTransaction({
          accountId,
          bucketId: giveBucket.id,
          amountCents: interestCents,
          memo: `Monthly Interest (${interestRate}%)`,
        });
        newTransactions.push(t);
      }
    }

    return res.json({ applied: newTransactions.length > 0, transactions: newTransactions });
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

  app.post(api.transactions.bulkDelete.path, async (req, res) => {
    try {
      const { ids, accountId } = api.transactions.bulkDelete.input.parse(req.body);
      const deleted = await storage.deleteTransactions(ids, accountId);
      return res.json({ deleted });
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

  app.post(api.transactions.bulkUpload.path, async (req, res) => {
    const parsedParams = api.transactions.bulkUpload.params.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = parsedParams.data.id;
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    try {
      const { transactions: txs } = api.transactions.bulkUpload.input.parse(req.body);
      const bs = await storage.getBucketsForAccount(accountId);
      const spendId = bs.find(b => b.category === "spend")?.id ?? null;
      const saveId = bs.find(b => b.category === "save")?.id ?? null;
      const giveId = bs.find(b => b.category === "give")?.id ?? null;

      let count = 0;
      for (const t of txs) {
        if (t.spend && spendId) {
          await storage.createTransaction({ accountId, bucketId: spendId, amountCents: Math.round(t.spend * 100), memo: t.memo });
          count++;
        }
        if (t.save && saveId) {
          await storage.createTransaction({ accountId, bucketId: saveId, amountCents: Math.round(t.save * 100), memo: t.memo });
          count++;
        }
        if (t.give && giveId) {
          await storage.createTransaction({ accountId, bucketId: giveId, amountCents: Math.round(t.give * 100), memo: t.memo });
          count++;
        }
      }

      return res.json({ count });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidationError(err));
      }
      throw err;
    }
  });

  return httpServer;
}
