import { useEffect, useMemo, useState } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { StatPill } from "@/components/StatPill";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAccounts, useAccountDashboard } from "@/hooks/use-accounts";
import { useBucketsForAccount } from "@/hooks/use-buckets";
import { useCreateTransaction } from "@/hooks/use-transactions";
import { MoneyField } from "@/components/MoneyField";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  HandCoins,
  HeartHandshake,
  PiggyBank,
  Plus,
  ArrowDownCircle,
  ArrowUpCircle,
  Sparkles,
  Receipt,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BucketCategory } from "@shared/schema";

function money(cents: number) {
  const n = (cents ?? 0) / 100;
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function CategoryCard({
  title,
  subtitle,
  amountCents,
  tone,
  icon,
  onAdd,
  testId,
}: {
  title: string;
  subtitle: string;
  amountCents: number;
  tone: "primary" | "mint" | "accent";
  icon: React.ReactNode;
  onAdd: () => void;
  testId: string;
}) {
  const toneClasses =
    tone === "primary"
      ? "from-primary/20 via-primary/10 to-transparent border-primary/20"
      : tone === "mint"
        ? "from-emerald-400/18 via-emerald-400/10 to-transparent border-emerald-400/25"
        : "from-accent/22 via-accent/10 to-transparent border-accent/25";

  return (
    <Card
      className={cn(
        "rounded-3xl border bg-gradient-to-br backdrop-blur",
        "shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all duration-300",
        "hover:-translate-y-0.5",
        toneClasses,
      )}
      data-testid={testId}
    >
      <div className="p-6 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl md:text-3xl leading-tight">{title}</h3>
              <Badge variant="secondary" className="rounded-xl font-extrabold">
                {subtitle}
              </Badge>
            </div>
            <p
              className="mt-3 text-3xl md:text-4xl font-black"
              data-testid={`${testId}-amount`}
            >
              {money(amountCents)}
            </p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-card/60 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
            {icon}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2">
          <Button
            onClick={onAdd}
            className={cn(
              "rounded-2xl px-5 py-6 font-extrabold",
              "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
              "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
              "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200",
            )}
            data-testid={`${testId}-add-transaction`}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add money
          </Button>

          <Button
            variant="outline"
            onClick={onAdd}
            className="rounded-2xl px-5 py-6 font-extrabold bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]"
            data-testid={`${testId}-quick-edit`}
          >
            <Sparkles className="h-4 w-4 mr-2 text-accent" />
            Quick add
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: accounts, isLoading: accountsLoading, error: accountsError } = useAccounts();

  const [activeAccountId, setActiveAccountId] = useState<number>(() => {
    const raw = localStorage.getItem("kidsbank.activeAccountId");
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : 0;
  });

  useEffect(() => {
    if (!accounts || accounts.length === 0) return;
    if (activeAccountId > 0) return;
    setActiveAccountId(accounts[0].id);
    localStorage.setItem("kidsbank.activeAccountId", String(accounts[0].id));
  }, [accounts, activeAccountId]);

  const dash = useAccountDashboard(activeAccountId);
  const bucketsQ = useBucketsForAccount(activeAccountId);

  const [txOpen, setTxOpen] = useState(false);
  const [txCategory, setTxCategory] = useState<BucketCategory>("spend");
  const [txBucketId, setTxBucketId] = useState<number | null>(null);
  const [txMemo, setTxMemo] = useState("");
  const [txIsDeposit, setTxIsDeposit] = useState(true);
  const [txAmountCentsAbs, setTxAmountCentsAbs] = useState(0);

  const createTx = useCreateTransaction();

  const bucketsByCategory = useMemo(() => {
    const list = bucketsQ.data ?? [];
    return {
      spend: list.filter((b) => b.category === "spend").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      save: list.filter((b) => b.category === "save").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      give: list.filter((b) => b.category === "give").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    };
  }, [bucketsQ.data]);

  const openAddForCategory = (cat: BucketCategory) => {
    setTxCategory(cat);
    setTxBucketId(null);
    setTxMemo("");
    setTxIsDeposit(true);
    setTxAmountCentsAbs(0);
    setTxOpen(true);
  };

  const activeAccount = accounts?.find((a) => a.id === activeAccountId) ?? null;

  const summary = dash.data?.summary;
  const spend = summary?.spendCents ?? 0;
  const save = summary?.saveCents ?? 0;
  const give = summary?.giveCents ?? 0;
  const total = summary?.totalCents ?? 0;

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold" data-testid="dashboard-subtitle">
              Pick an account, then track Spend / Save / Give.
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl lg:text-5xl leading-[1.05]" data-testid="dashboard-title">
              {activeAccount ? (
                <>
                  {activeAccount.name}’s dashboard
                </>
              ) : (
                "Dashboard"
              )}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <Select
              value={activeAccountId ? String(activeAccountId) : undefined}
              onValueChange={(v) => {
                const id = Number(v);
                setActiveAccountId(id);
                localStorage.setItem("kidsbank.activeAccountId", String(id));
              }}
            >
              <SelectTrigger
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all"
                data-testid="account-switcher"
              >
                <SelectValue placeholder="Choose an account" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                {(accounts ?? []).map((a) => (
                  <SelectItem key={a.id} value={String(a.id)} data-testid={`account-option-${a.id}`}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={() => openAddForCategory("spend")}
              className="h-12 rounded-2xl font-extrabold bg-gradient-to-r from-accent to-accent/85 text-accent-foreground shadow-[var(--shadow-lg)] shadow-accent/20 hover:shadow-[var(--shadow-xl)] hover:-translate-y-0.5 transition-all"
              data-testid="dashboard-add-transaction"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add transaction
            </Button>
          </div>
        </div>

        {accountsLoading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-3xl border border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)] p-6 animate-pulse"
              >
                <div className="h-4 w-28 bg-muted rounded" />
                <div className="mt-4 h-10 w-40 bg-muted rounded" />
                <div className="mt-6 h-12 w-full bg-muted rounded-2xl" />
              </div>
            ))}
          </div>
        ) : accountsError ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6 text-primary" />}
            title="Couldn’t load accounts"
            description={(accountsError as Error).message}
            data-testid="accounts-error"
          />
        ) : !accounts || accounts.length === 0 ? (
          <EmptyState
            icon={<HandCoins className="h-6 w-6 text-primary" />}
            title="No accounts yet"
            description="Create an account for each kid (or a family member) to get started."
            action={
              <Button asChild className="rounded-2xl font-extrabold" data-testid="go-accounts">
                {/* wouter Link renders <a> */}
                <a href="/accounts">Go to Accounts</a>
              </Button>
            }
            data-testid="accounts-empty"
          />
        ) : (
          <>
            <div className="mt-7 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatPill
                label="Total balance"
                value={money(total)}
                icon={<HandCoins className="h-5 w-5 text-primary" />}
                tone="primary"
                data-testid="stat-total"
              />
              <StatPill
                label="Spend"
                value={money(spend)}
                icon={<ArrowDownCircle className="h-5 w-5 text-rose-500" />}
                tone="rose"
                data-testid="stat-spend"
              />
              <StatPill
                label="Save"
                value={money(save)}
                icon={<PiggyBank className="h-5 w-5 text-emerald-500" />}
                tone="mint"
                data-testid="stat-save"
              />
              <StatPill
                label="Give"
                value={money(give)}
                icon={<HeartHandshake className="h-5 w-5 text-accent" />}
                tone="accent"
                data-testid="stat-give"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
              <CategoryCard
                title="Spend"
                subtitle="for fun stuff"
                amountCents={spend}
                tone="primary"
                icon={<ArrowDownCircle className="h-6 w-6 text-rose-500" />}
                onAdd={() => openAddForCategory("spend")}
                testId="card-spend"
              />
              <CategoryCard
                title="Save"
                subtitle="for later"
                amountCents={save}
                tone="mint"
                icon={<PiggyBank className="h-6 w-6 text-emerald-500" />}
                onAdd={() => openAddForCategory("save")}
                testId="card-save"
              />
              <CategoryCard
                title="Give"
                subtitle="help others"
                amountCents={give}
                tone="accent"
                icon={<HeartHandshake className="h-6 w-6 text-accent" />}
                onAdd={() => openAddForCategory("give")}
                testId="card-give"
              />
            </div>

            <Card className="mt-6 rounded-3xl border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)]">
              <div className="p-6 md:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-2xl md:text-3xl">Recent activity</h3>
                    <p className="mt-1 text-sm text-muted-foreground font-bold">
                      Last {Math.min(dash.data?.recentTransactions?.length ?? 0, 10)} transactions
                    </p>
                  </div>
                  <Button asChild variant="outline" className="rounded-2xl font-extrabold" data-testid="view-all-transactions">
                    <a href="/transactions">View all</a>
                  </Button>
                </div>

                {dash.isLoading ? (
                  <div className="mt-5 space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    ))}
                  </div>
                ) : dash.error ? (
                  <div className="mt-5 text-sm text-destructive" data-testid="dashboard-recent-error">
                    {(dash.error as Error).message}
                  </div>
                ) : (dash.data?.recentTransactions?.length ?? 0) === 0 ? (
                  <div className="mt-5 text-sm text-muted-foreground" data-testid="dashboard-recent-empty">
                    No transactions yet. Add your first deposit!
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-border/60">
                    {(dash.data?.recentTransactions ?? []).slice(0, 10).map((t) => (
                      <div key={t.id} className="py-3 flex items-center justify-between gap-3" data-testid={`recent-tx-${t.id}`}>
                        <div className="min-w-0">
                          <p className="font-extrabold truncate">{t.memo || "Transaction"}</p>
                          <p className="text-xs text-muted-foreground font-bold">
                            {new Date(t.createdAt as unknown as string).toLocaleString()}
                          </p>
                        </div>
                        <div className={cn("font-black tabular-nums", t.amountCents >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400")}>
                          {money(t.amountCents)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </>
        )}
      </div>

      <Dialog open={txOpen} onOpenChange={setTxOpen}>
        <DialogContent className="rounded-3xl border-border/70 shadow-[var(--shadow-2xl)] bg-card/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="text-2xl md:text-3xl" data-testid="tx-dialog-title">
              Add a transaction
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 grid grid-cols-1 gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button
                type="button"
                onClick={() => setTxIsDeposit(true)}
                variant={txIsDeposit ? "default" : "outline"}
                className={cn(
                  "rounded-2xl h-12 font-extrabold",
                  txIsDeposit &&
                    "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-[var(--shadow-lg)] shadow-emerald-500/25",
                )}
                data-testid="tx-type-deposit"
              >
                <ArrowUpCircle className="h-4 w-4 mr-2" />
                Deposit
              </Button>
              <Button
                type="button"
                onClick={() => setTxIsDeposit(false)}
                variant={!txIsDeposit ? "default" : "outline"}
                className={cn(
                  "rounded-2xl h-12 font-extrabold",
                  !txIsDeposit &&
                    "bg-gradient-to-r from-rose-500 to-rose-400 text-white shadow-[var(--shadow-lg)] shadow-rose-500/25",
                )}
                data-testid="tx-type-withdraw"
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
                  value={txCategory}
                  onValueChange={(v) => {
                    setTxCategory(v as BucketCategory);
                    setTxBucketId(null);
                  }}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="tx-category">
                    <SelectValue placeholder="Pick category" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="spend" data-testid="tx-category-spend">Spend</SelectItem>
                    <SelectItem value="save" data-testid="tx-category-save">Save</SelectItem>
                    <SelectItem value="give" data-testid="tx-category-give">Give</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-xs font-extrabold text-muted-foreground mb-2">
                  Bucket (optional)
                </p>
                <Select
                  value={txBucketId === null ? "none" : String(txBucketId)}
                  onValueChange={(v) => setTxBucketId(v === "none" ? null : Number(v))}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="tx-bucket">
                    <SelectValue placeholder="Choose bucket" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="none" data-testid="tx-bucket-none">
                      No bucket
                    </SelectItem>
                    {(bucketsByCategory[txCategory] ?? []).map((b) => (
                      <SelectItem key={b.id} value={String(b.id)} data-testid={`tx-bucket-${b.id}`}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">
                Amount
              </p>
              <MoneyField
                valueCents={txAmountCentsAbs}
                onChangeCents={setTxAmountCentsAbs}
                inputTestId="tx-amount"
              />
              <p className="mt-2 text-xs text-muted-foreground font-bold" data-testid="tx-amount-hint">
                Stored as cents in the database.
              </p>
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">
                Memo
              </p>
              <Input
                value={txMemo}
                onChange={(e) => setTxMemo(e.target.value)}
                placeholder="e.g., allowance, candy, donation"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="tx-memo"
              />
            </div>

            {createTx.error ? (
              <div className="text-sm text-destructive font-bold" data-testid="tx-error">
                {(createTx.error as Error).message}
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTxOpen(false)}
                className="rounded-2xl font-extrabold"
                data-testid="tx-cancel"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (!activeAccountId) return;
                  const signed = txIsDeposit ? txAmountCentsAbs : -Math.abs(txAmountCentsAbs);
                  createTx.mutate(
                    {
                      accountId: activeAccountId,
                      bucketId: txBucketId,
                      amountCents: signed,
                      memo: txMemo ?? "",
                    },
                    {
                      onSuccess: () => {
                        setTxOpen(false);
                      },
                    },
                  );
                }}
                disabled={createTx.isPending || !activeAccountId || txAmountCentsAbs <= 0}
                className={cn(
                  "rounded-2xl font-extrabold h-12",
                  "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                  "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0",
                )}
                data-testid="tx-submit"
              >
                {createTx.isPending ? (
                  "Adding…"
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Add transaction
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </KidsBankShell>
  );
}
