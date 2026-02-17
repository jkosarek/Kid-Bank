import { db } from "./db";
import {
  accounts,
  buckets,
  transactions,
  users,
  type Account,
  type AccountsListResponse,
  type Bucket,
  type BucketsListResponse,
  type CreateAccountRequest,
  type CreateBucketRequest,
  type CreateTransactionRequest,
  type CreateUserRequest,
  type UpdateAccountRequest,
  type MoneySummaryResponse,
  type Transaction,
  type TransactionsListResponse,
  type UpdateBucketRequest,
  type User,
} from "@shared/schema";
import { desc, eq, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUsers(): Promise<User[]>;
  createUser(input: CreateUserRequest): Promise<User>;

  // Accounts
  getAccounts(): Promise<AccountsListResponse>;
  getAccount(id: number): Promise<Account | undefined>;
  createAccount(input: CreateAccountRequest): Promise<Account>;
  updateAccount(id: number, updates: UpdateAccountRequest): Promise<Account | undefined>;

  // Buckets
  getBucketsForAccount(accountId: number): Promise<BucketsListResponse>;
  createBucket(input: CreateBucketRequest): Promise<Bucket>;
  updateBucket(id: number, updates: UpdateBucketRequest): Promise<Bucket | undefined>;
  deleteBucket(id: number): Promise<boolean>;

  // Transactions
  getTransactionsForAccount(
    accountId: number,
    opts?: { limit?: number }
  ): Promise<TransactionsListResponse>;
  createTransaction(input: CreateTransactionRequest): Promise<Transaction>;
  deleteTransaction(id: number): Promise<boolean>;
  deleteTransactions(ids: number[], accountId: number): Promise<number>;

  // Summary
  getMoneySummary(accountId: number): Promise<MoneySummaryResponse>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.displayName);
  }

  async createUser(input: CreateUserRequest): Promise<User> {
    const [created] = await db.insert(users).values(input).returning();
    return created;
  }

  // Accounts
  async getAccounts(): Promise<AccountsListResponse> {
    return await db.select().from(accounts).orderBy(accounts.name);
  }

  async getAccount(id: number): Promise<Account | undefined> {
    const [row] = await db.select().from(accounts).where(eq(accounts.id, id));
    return row || undefined;
  }

  async createAccount(input: CreateAccountRequest): Promise<Account> {
    const [created] = await db.insert(accounts).values(input).returning();
    return created;
  }

  async updateAccount(
    id: number,
    updates: UpdateAccountRequest
  ): Promise<Account | undefined> {
    const [updated] = await db
      .update(accounts)
      .set(updates)
      .where(eq(accounts.id, id))
      .returning();
    return updated || undefined;
  }

  // Buckets
  async getBucketsForAccount(accountId: number): Promise<BucketsListResponse> {
    return await db
      .select()
      .from(buckets)
      .where(eq(buckets.accountId, accountId))
      .orderBy(buckets.sortOrder, buckets.category, buckets.name);
  }

  async createBucket(input: CreateBucketRequest): Promise<Bucket> {
    const [created] = await db.insert(buckets).values(input).returning();
    return created;
  }

  async updateBucket(
    id: number,
    updates: UpdateBucketRequest
  ): Promise<Bucket | undefined> {
    const [updated] = await db
      .update(buckets)
      .set(updates)
      .where(eq(buckets.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteBucket(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(buckets)
      .where(eq(buckets.id, id))
      .returning({ id: buckets.id });
    return Boolean(deleted);
  }

  // Transactions
  async getTransactionsForAccount(
    accountId: number,
    opts?: { limit?: number }
  ): Promise<TransactionsListResponse> {
    const limit = opts?.limit ?? 50;
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.accountId, accountId))
      .orderBy(desc(transactions.createdAt), desc(transactions.id))
      .limit(limit);
  }

  async createTransaction(input: CreateTransactionRequest): Promise<Transaction> {
    const [created] = await db.insert(transactions).values(input).returning();
    return created;
  }

  async deleteTransaction(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(transactions)
      .where(eq(transactions.id, id))
      .returning({ id: transactions.id });
    return Boolean(deleted);
  }

  async deleteTransactions(ids: number[], accountId: number): Promise<number> {
    if (ids.length === 0) return 0;
    const deleted = await db
      .delete(transactions)
      .where(sql`${transactions.id} = ANY(${ids}) AND ${transactions.accountId} = ${accountId}`)
      .returning({ id: transactions.id });
    return deleted.length;
  }

  // Summary
  async getMoneySummary(accountId: number): Promise<MoneySummaryResponse> {
    // Sum transactions by bucket category (Spend/Save/Give).
    const rows = await db
      .select({
        category: buckets.category,
        sumCents: sql<number>`COALESCE(SUM(${transactions.amountCents}), 0)`.as(
          "sum_cents"
        ),
      })
      .from(transactions)
      .leftJoin(buckets, eq(transactions.bucketId, buckets.id))
      .where(eq(transactions.accountId, accountId))
      .groupBy(buckets.category);

    const spendCents = Number(
      rows.find((r) => r.category === "spend")?.sumCents ?? 0,
    );
    const saveCents = Number(rows.find((r) => r.category === "save")?.sumCents ?? 0);
    const giveCents = Number(rows.find((r) => r.category === "give")?.sumCents ?? 0);

    const totalRow = await db
      .select({
        totalCents:
          sql<number>`COALESCE(SUM(${transactions.amountCents}), 0)`.as(
            "total_cents"
          ),
      })
      .from(transactions)
      .where(eq(transactions.accountId, accountId));

    const totalCents = Number(totalRow[0]?.totalCents ?? 0);

    return {
      accountId,
      spendCents,
      saveCents,
      giveCents,
      totalCents,
    };
  }
}

export const storage = new DatabaseStorage();
