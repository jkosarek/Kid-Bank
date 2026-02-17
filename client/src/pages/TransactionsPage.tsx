import { useEffect, useMemo, useState } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MoneyField } from "@/components/MoneyField";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAccounts } from "@/hooks/use-accounts";
import { useBucketsForAccount } from "@/hooks/use-buckets";
import { useBulkDeleteTransactions, useCreateTransaction, useDeleteTransaction, useTransactionsForAccount } from "@/hooks/use-transactions";
import { cn } from "@/lib/utils";
import type { BucketCategory, Transaction } from "@shared/schema";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckSquare,
  Filter,
  Plus,
  Receipt,
  Square,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function money(cents: number) {
  const n = (cents ?? 0) / 100;
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function formatWhen(createdAt: unknown) {
  const d = new Date(createdAt as string);
  if (Number.isNaN(d.getTime())) return String(createdAt ?? "");
  return d.toLocaleString();
}

export default function TransactionsPage() {
  const accountsQ = useAccounts();
  const accounts = accountsQ.data ?? [];

  const [accountId, setAccountId] = useState<number>(() => {
    const raw = localStorage.getItem("kidsbank.activeAccountId");
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : 0;
  });

  const bucketsQ = useBucketsForAccount(accountId);
  const txQ = useTransactionsForAccount(accountId, 200);

  const createTx = useCreateTransaction();
  const deleteTx = useDeleteTransaction();
  const bulkDeleteTx = useBulkDeleteTransactions();

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);

  const [open, setOpen] = useState(false);
  const [isDeposit, setIsDeposit] = useState(true);
  const [category, setCategory] = useState<BucketCategory>("spend");
  const [bucketId, setBucketId] = useState<number | null>(null);
  const [memo, setMemo] = useState("");
  const [amountAbsCents, setAmountAbsCents] = useState(0);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [accountId]);

  const [filterCategory, setFilterCategory] = useState<BucketCategory | "all">("all");
  const [filterBucketId, setFilterBucketId] = useState<number | "all">("all");
  const [search, setSearch] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const buckets = bucketsQ.data ?? [];
  const bucketMap = useMemo(() => new Map(buckets.map((b) => [b.id, b])), [buckets]);

  const filtered = useMemo(() => {
    const list = txQ.data ?? [];
    return list
      .filter((t) => {
        const b = t.bucketId ? bucketMap.get(t.bucketId) : null;
        if (filterCategory !== "all" && b?.category !== filterCategory) return false;
        if (filterBucketId !== "all" && (t.bucketId ?? null) !== filterBucketId) return false;
        if (search.trim()) {
          const s = search.trim().toLowerCase();
          const hay = `${t.memo ?? ""}`.toLowerCase();
          if (!hay.includes(s)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ad = new Date(a.createdAt as unknown as string).getTime();
        const bd = new Date(b.createdAt as unknown as string).getTime();
        return (bd || 0) - (ad || 0);
      });
  }, [txQ.data, bucketMap, filterCategory, filterBucketId, search]);

  const activeAccount = accounts.find((a) => a.id === accountId) ?? null;

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(t => t.id)));
    }
  };

  const allSelected = filtered.length > 0 && selectedIds.size === filtered.length;

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold" data-testid="transactions-subtitle">
              Add deposits and withdrawals. Assign to a bucket when you can.
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl lg:text-5xl leading-[1.05]" data-testid="transactions-title">
              Transactions {activeAccount ? <span className="text-muted-foreground">for {activeAccount.name}</span> : null}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <Select
              value={accountId ? String(accountId) : undefined}
              onValueChange={(v) => {
                const id = Number(v);
                setAccountId(id);
                localStorage.setItem("kidsbank.activeAccountId", String(id));
              }}
            >
              <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="transactions-account">
                <SelectValue placeholder="Choose account" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)} data-testid={`transactions-account-${a.id}`}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={() => {
                setIsDeposit(true);
                setCategory("spend");
                setBucketId(null);
                setMemo("");
                setAmountAbsCents(0);
                setOpen(true);
              }}
              className={cn(
                "h-12 rounded-2xl font-extrabold",
                "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                "hover:-translate-y-0.5 transition-all duration-200",
              )}
              data-testid="transactions-create-open"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add
            </Button>
          </div>
        </div>

        <Card className="mt-7 rounded-3xl border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)]">
          <div className="p-5 md:p-6">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary/18 via-accent/16 to-emerald-400/10 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
                <Filter className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl">Filter & search</h3>
                <p className="text-xs md:text-sm text-muted-foreground font-bold">
                  Find a transaction fast.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search memo…"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="transactions-search"
              />

              <Select value={filterCategory} onValueChange={(v) => setFilterCategory(v as any)}>
                <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="transactions-filter-category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="all" data-testid="transactions-filter-category-all">All categories</SelectItem>
                  <SelectItem value="spend" data-testid="transactions-filter-category-spend">Spend</SelectItem>
                  <SelectItem value="save" data-testid="transactions-filter-category-save">Save</SelectItem>
                  <SelectItem value="give" data-testid="transactions-filter-category-give">Give</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={String(filterBucketId)}
                onValueChange={(v) => setFilterBucketId(v === "all" ? "all" : Number(v))}
              >
                <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="transactions-filter-bucket">
                  <SelectValue placeholder="Bucket" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="all" data-testid="transactions-filter-bucket-all">All buckets</SelectItem>
                  {buckets.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)} data-testid={`transactions-filter-bucket-${b.id}`}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {accountsQ.isLoading ? (
          <div className="mt-6 h-40 rounded-3xl bg-card/60 backdrop-blur border border-border/70 shadow-[var(--shadow-md)] animate-pulse" />
        ) : accountsQ.error ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6 text-primary" />}
            title="Couldn’t load accounts"
            description={(accountsQ.error as Error).message}
            data-testid="transactions-accounts-error"
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={<WalletCards className="h-6 w-6 text-primary" />}
            title="Create an account first"
            description="Transactions belong to an account."
            action={
              <Button asChild className="rounded-2xl font-extrabold" data-testid="transactions-go-accounts">
                <a href="/accounts">Go to Accounts</a>
              </Button>
            }
            data-testid="transactions-no-accounts"
          />
        ) : txQ.isLoading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 rounded-3xl bg-card/60 backdrop-blur border border-border/70 shadow-[var(--shadow-sm)] animate-pulse" />
            ))}
          </div>
        ) : txQ.error ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6 text-primary" />}
            title="Couldn’t load transactions"
            description={(txQ.error as Error).message}
            data-testid="transactions-error"
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6 text-primary" />}
            title="No matching transactions"
            description="Try clearing filters or add a new transaction."
            action={
              <Button
                onClick={() => setOpen(true)}
                className="rounded-2xl font-extrabold"
                data-testid="transactions-empty-add"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add transaction
              </Button>
            }
            data-testid="transactions-empty"
          />
        ) : (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleSelectAll}
                  className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="tx-select-all"
                >
                  {allSelected ? (
                    <CheckSquare className="h-5 w-5 text-primary" />
                  ) : (
                    <Square className="h-5 w-5" />
                  )}
                  {allSelected ? "Deselect all" : "Select all"}
                </button>
                {selectedIds.size > 0 && (
                  <span className="text-xs text-muted-foreground font-bold">
                    ({selectedIds.size} selected)
                  </span>
                )}
              </div>

              {selectedIds.size > 0 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => setSelectedIds(new Set())}
                    className="rounded-2xl font-bold text-sm"
                    data-testid="tx-clear-selection"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setBulkConfirmOpen(true)}
                    className="rounded-2xl font-bold text-sm"
                    data-testid="tx-bulk-delete"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete {selectedIds.size}
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-3" data-testid="transactions-list">
              {filtered.map((t) => {
                const b = t.bucketId ? bucketMap.get(t.bucketId) : null;
                const positive = t.amountCents >= 0;
                const isSelected = selectedIds.has(t.id);

                return (
                  <Card
                    key={t.id}
                    className={cn(
                      "rounded-3xl border-border/70 bg-card/60 backdrop-blur",
                      "shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all duration-300",
                      "hover:-translate-y-0.5",
                      isSelected && "ring-2 ring-primary/40 border-primary/30",
                    )}
                    data-testid={`tx-card-${t.id}`}
                  >
                    <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => toggleSelect(t.id)}
                          className="flex-none mt-0.5"
                          data-testid={`tx-checkbox-${t.id}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5 text-primary" />
                          ) : (
                            <Square className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
                          )}
                        </button>

                        <div
                          className={cn(
                            "h-11 w-11 rounded-2xl border shadow-[var(--shadow-sm)] grid place-items-center flex-none",
                            positive
                              ? "bg-gradient-to-br from-emerald-500/18 via-emerald-400/10 to-transparent border-emerald-400/25"
                              : "bg-gradient-to-br from-rose-500/18 via-rose-400/10 to-transparent border-rose-400/25",
                          )}
                        >
                          {positive ? (
                            <ArrowUpCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ArrowDownCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="font-extrabold truncate" data-testid={`tx-memo-${t.id}`}>
                            {t.memo || "Transaction"}
                          </p>
                          <p className="text-xs text-muted-foreground font-bold truncate" data-testid={`tx-meta-${t.id}`}>
                            {formatWhen(t.createdAt)}{" "}
                            {b ? (
                              <>
                                • <span className="text-foreground font-black">{b.category}</span> /{" "}
                                <span className="text-foreground font-black">{b.name}</span>
                              </>
                            ) : (
                              "• No bucket"
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3">
                        <div
                          className={cn(
                            "text-lg md:text-xl font-black tabular-nums",
                            positive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400",
                          )}
                          data-testid={`tx-amount-${t.id}`}
                        >
                          {money(t.amountCents)}
                        </div>

                        <Button
                          variant="destructive"
                          size="icon"
                          className="rounded-2xl"
                          onClick={() => {
                            setPendingDelete(t);
                            setConfirmOpen(true);
                          }}
                          data-testid={`tx-delete-${t.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl border-border/70 shadow-[var(--shadow-2xl)] bg-card/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="text-2xl md:text-3xl" data-testid="tx-create-title">
              Add transaction
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button
                type="button"
                onClick={() => setIsDeposit(true)}
                variant={isDeposit ? "default" : "outline"}
                className={cn(
                  "rounded-2xl h-12 font-extrabold",
                  isDeposit &&
                    "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-[var(--shadow-lg)] shadow-emerald-500/25",
                )}
                data-testid="tx-create-deposit"
              >
                <ArrowUpCircle className="h-4 w-4 mr-2" />
                Deposit
              </Button>

              <Button
                type="button"
                onClick={() => setIsDeposit(false)}
                variant={!isDeposit ? "default" : "outline"}
                className={cn(
                  "rounded-2xl h-12 font-extrabold",
                  !isDeposit &&
                    "bg-gradient-to-r from-rose-500 to-rose-400 text-white shadow-[var(--shadow-lg)] shadow-rose-500/25",
                )}
                data-testid="tx-create-withdraw"
              >
                <ArrowDownCircle className="h-4 w-4 mr-2" />
                Withdraw
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-extrabold text-muted-foreground mb-2">
                  Category
                </p>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    setCategory(v as BucketCategory);
                    setBucketId(null);
                  }}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="tx-create-category">
                    <SelectValue placeholder="Pick category" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="spend" data-testid="tx-create-category-spend">Spend</SelectItem>
                    <SelectItem value="save" data-testid="tx-create-category-save">Save</SelectItem>
                    <SelectItem value="give" data-testid="tx-create-category-give">Give</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-xs font-extrabold text-muted-foreground mb-2">
                  Bucket (optional)
                </p>
                <Select
                  value={bucketId === null ? "none" : String(bucketId)}
                  onValueChange={(v) => setBucketId(v === "none" ? null : Number(v))}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="tx-create-bucket">
                    <SelectValue placeholder="Choose bucket" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="none" data-testid="tx-create-bucket-none">
                      No bucket
                    </SelectItem>
                    {buckets
                      .filter((b) => b.category === category)
                      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                      .map((b) => (
                        <SelectItem key={b.id} value={String(b.id)} data-testid={`tx-create-bucket-${b.id}`}>
                          {b.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Amount</p>
              <MoneyField valueCents={amountAbsCents} onChangeCents={setAmountAbsCents} inputTestId="tx-create-amount" />
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Memo</p>
              <Input
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="e.g., allowance, snack, donation"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="tx-create-memo"
              />
            </div>

            {createTx.error ? (
              <div className="text-sm text-destructive font-bold" data-testid="tx-create-error">
                {(createTx.error as Error).message}
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-1">
              <Button
                variant="outline"
                className="rounded-2xl font-extrabold"
                onClick={() => setOpen(false)}
                data-testid="tx-create-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!accountId || amountAbsCents <= 0) return;
                  const signed = isDeposit ? amountAbsCents : -Math.abs(amountAbsCents);
                  createTx.mutate(
                    { accountId, bucketId, amountCents: signed, memo: memo ?? "" },
                    { onSuccess: () => setOpen(false) },
                  );
                }}
                disabled={createTx.isPending || !accountId || amountAbsCents <= 0}
                className={cn(
                  "rounded-2xl font-extrabold h-12",
                  "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                  "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                  "hover:-translate-y-0.5 transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0",
                )}
                data-testid="tx-create-submit"
              >
                {createTx.isPending ? "Adding…" : "Add transaction"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this transaction?"
        description="This can’t be undone."
        confirmText="Delete"
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteTx.mutate(
            { id: pendingDelete.id, accountId: pendingDelete.accountId },
            { onSuccess: () => setConfirmOpen(false) },
          );
        }}
        confirmTestId="tx-delete-confirm"
        cancelTestId="tx-delete-cancel"
      />

      <ConfirmDialog
        open={bulkConfirmOpen}
        onOpenChange={setBulkConfirmOpen}
        title={`Delete ${selectedIds.size} transactions?`}
        description="This will permanently remove all selected transactions. This can't be undone."
        confirmText={`Delete ${selectedIds.size}`}
        onConfirm={() => {
          if (!accountId || selectedIds.size === 0) return;
          bulkDeleteTx.mutate(
            { ids: Array.from(selectedIds), accountId },
            {
              onSuccess: () => {
                setBulkConfirmOpen(false);
                setSelectedIds(new Set());
              },
            },
          );
        }}
        confirmTestId="tx-bulk-delete-confirm"
        cancelTestId="tx-bulk-delete-cancel"
      />
    </KidsBankShell>
  );
}
