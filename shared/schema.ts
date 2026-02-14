import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  serial,
  timestamp,
  numeric,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// =====================================================
// TABLES
// =====================================================

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  displayName: text("display_name").notNull(),
});

export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ownerUserId: varchar("owner_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // Monthly interest rate as a percentage (e.g., 10 for 10%)
  interestRate: numeric("interest_rate", { precision: 5, scale: 2 }).notNull().default("10.00"),
});

export const buckets = pgTable("buckets", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  // spend | save | give
  category: text("category").notNull(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  bucketId: integer("bucket_id").references(() => buckets.id, {
    onDelete: "set null",
  }),
  // positive = deposit/credit, negative = withdrawal/debit
  amountCents: integer("amount_cents").notNull(),
  memo: text("memo").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// =====================================================
// RELATIONS
// =====================================================

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
}));

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  owner: one(users, {
    fields: [accounts.ownerUserId],
    references: [users.id],
  }),
  buckets: many(buckets),
  transactions: many(transactions),
}));

export const bucketsRelations = relations(buckets, ({ one, many }) => ({
  account: one(accounts, {
    fields: [buckets.accountId],
    references: [accounts.id],
  }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  account: one(accounts, {
    fields: [transactions.accountId],
    references: [accounts.id],
  }),
  bucket: one(buckets, {
    fields: [transactions.bucketId],
    references: [buckets.id],
  }),
}));

// =====================================================
// ZOD SCHEMAS
// =====================================================

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
});

export const insertBucketSchema = createInsertSchema(buckets).omit({
  id: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

// =====================================================
// EXPLICIT API CONTRACT TYPES
// =====================================================

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Account = typeof accounts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;

export type Bucket = typeof buckets.$inferSelect;
export type InsertBucket = z.infer<typeof insertBucketSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type BucketCategory = "spend" | "save" | "give";

export type CreateUserRequest = InsertUser;
export type CreateAccountRequest = InsertAccount;
export type UpdateAccountRequest = Partial<InsertAccount>;
export type CreateBucketRequest = InsertBucket;
export type UpdateBucketRequest = Partial<InsertBucket>;

export type CreateTransactionRequest = InsertTransaction;
export type TransactionsListResponse = Transaction[];
export type AccountsListResponse = Account[];
export type BucketsListResponse = Bucket[];

export interface MoneySummaryResponse {
  accountId: number;
  spendCents: number;
  saveCents: number;
  giveCents: number;
  totalCents: number;
}

export interface AccountDashboardResponse {
  account: Account;
  buckets: Bucket[];
  summary: MoneySummaryResponse;
  recentTransactions: Transaction[];
}
