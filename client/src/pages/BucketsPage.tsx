import { useMemo, useState } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAccounts } from "@/hooks/use-accounts";
import { useBucketsForAccount, useCreateBucket, useDeleteBucket, useUpdateBucket } from "@/hooks/use-buckets";
import type { Bucket, BucketCategory } from "@shared/schema";
import { cn } from "@/lib/utils";
import { HeartHandshake, PiggyBank, Plus, Sparkles, Trash2, Pencil, ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const categories: Array<{ key: BucketCategory; label: string; icon: React.ReactNode; tint: string }> = [
  { key: "spend", label: "Spend", icon: <Sparkles className="h-5 w-5 text-rose-500" />, tint: "from-rose-400/18 via-rose-400/8 to-transparent border-rose-400/25" },
  { key: "save", label: "Save", icon: <PiggyBank className="h-5 w-5 text-emerald-500" />, tint: "from-emerald-400/18 via-emerald-400/10 to-transparent border-emerald-400/25" },
  { key: "give", label: "Give", icon: <HeartHandshake className="h-5 w-5 text-accent" />, tint: "from-accent/20 via-accent/10 to-transparent border-accent/25" },
];

export default function BucketsPage() {
  const accountsQ = useAccounts();
  const accounts = accountsQ.data ?? [];

  const [accountId, setAccountId] = useState<number>(() => {
    const raw = localStorage.getItem("kidsbank.activeAccountId");
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : (accounts[0]?.id ?? 0);
  });

  const bucketsQ = useBucketsForAccount(accountId);
  const createBucket = useCreateBucket();
  const updateBucket = useUpdateBucket();
  const deleteBucket = useDeleteBucket();

  const [createOpen, setCreateOpen] = useState(false);
  const [createCategory, setCreateCategory] = useState<BucketCategory>("spend");
  const [createName, setCreateName] = useState("");
  const [createSortOrder, setCreateSortOrder] = useState<number>(0);

  const [editOpen, setEditOpen] = useState(false);
  const [edit, setEdit] = useState<Bucket | null>(null);
  const [editName, setEditName] = useState("");
  const [editSortOrder, setEditSortOrder] = useState<number>(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Bucket | null>(null);

  const grouped = useMemo(() => {
    const list = bucketsQ.data ?? [];
    return {
      spend: list.filter((b) => b.category === "spend").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      save: list.filter((b) => b.category === "save").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      give: list.filter((b) => b.category === "give").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    };
  }, [bucketsQ.data]);

  const activeAccount = accounts.find((a) => a.id === accountId) ?? null;

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold" data-testid="buckets-subtitle">
              Buckets are sub-categories inside Spend / Save / Give.
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl lg:text-5xl leading-[1.05]" data-testid="buckets-title">
              Buckets {activeAccount ? <span className="text-muted-foreground">for {activeAccount.name}</span> : null}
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
              <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="buckets-account">
                <SelectValue placeholder="Choose account" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)} data-testid={`buckets-account-${a.id}`}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={() => {
                setCreateCategory("spend");
                setCreateName("");
                setCreateSortOrder(0);
                setCreateOpen(true);
              }}
              className={cn(
                "h-12 rounded-2xl font-extrabold",
                "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                "hover:-translate-y-0.5 transition-all duration-200",
              )}
              data-testid="bucket-create-open"
            >
              <Plus className="h-4 w-4 mr-2" />
              New bucket
            </Button>
          </div>
        </div>

        {accountsQ.isLoading ? (
          <div className="mt-7 h-40 rounded-3xl bg-card/60 backdrop-blur border border-border/70 shadow-[var(--shadow-md)] animate-pulse" />
        ) : accountsQ.error ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6 text-primary" />}
            title="Couldn’t load accounts"
            description={(accountsQ.error as Error).message}
            data-testid="buckets-accounts-error"
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6 text-primary" />}
            title="Create an account first"
            description="Buckets belong to an account."
            action={
              <Button asChild className="rounded-2xl font-extrabold" data-testid="buckets-go-accounts">
                <a href="/accounts">Go to Accounts</a>
              </Button>
            }
            data-testid="buckets-no-accounts"
          />
        ) : (
          <>
            {bucketsQ.isLoading ? (
              <div className="mt-7 grid grid-cols-1 lg:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-3xl border border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)] p-6 animate-pulse">
                    <div className="h-6 w-32 bg-muted rounded" />
                    <div className="mt-4 space-y-2">
                      <div className="h-12 w-full bg-muted rounded-2xl" />
                      <div className="h-12 w-full bg-muted rounded-2xl" />
                      <div className="h-12 w-full bg-muted rounded-2xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : bucketsQ.error ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6 text-primary" />}
                title="Couldn’t load buckets"
                description={(bucketsQ.error as Error).message}
                data-testid="buckets-error"
              />
            ) : (
              <div className="mt-7 grid grid-cols-1 lg:grid-cols-3 gap-4">
                {categories.map((c) => (
                  <Card
                    key={c.key}
                    className={cn(
                      "rounded-3xl border bg-gradient-to-br backdrop-blur",
                      "shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all duration-300 hover:-translate-y-0.5",
                      c.tint,
                    )}
                    data-testid={`bucket-category-${c.key}`}
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-2xl md:text-3xl">{c.label}</h3>
                          <p className="mt-1 text-sm text-muted-foreground font-bold" data-testid={`bucket-count-${c.key}`}>
                            {(grouped[c.key] ?? []).length} bucket(s)
                          </p>
                        </div>
                        <div className="h-11 w-11 rounded-2xl bg-card/60 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
                          {c.icon}
                        </div>
                      </div>

                      <div className="mt-5 space-y-2">
                        {(grouped[c.key] ?? []).length === 0 ? (
                          <div className="text-sm text-muted-foreground font-bold" data-testid={`bucket-empty-${c.key}`}>
                            No buckets here yet.
                          </div>
                        ) : (
                          (grouped[c.key] ?? []).map((b) => (
                            <div
                              key={b.id}
                              className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-sm)] px-4 py-3 flex items-center justify-between gap-3"
                              data-testid={`bucket-row-${b.id}`}
                            >
                              <div className="min-w-0">
                                <p className="font-extrabold truncate" data-testid={`bucket-name-${b.id}`}>
                                  {b.name}
                                </p>
                                <p className="text-xs text-muted-foreground font-bold flex items-center gap-2">
                                  <ArrowUpDown className="h-3.5 w-3.5" />
                                  Sort order: <span data-testid={`bucket-sort-${b.id}`}>{b.sortOrder ?? 0}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="rounded-2xl bg-card/70"
                                  onClick={() => {
                                    setEdit(b);
                                    setEditName(b.name);
                                    setEditSortOrder(b.sortOrder ?? 0);
                                    setEditOpen(true);
                                  }}
                                  data-testid={`bucket-edit-${b.id}`}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="rounded-2xl"
                                  onClick={() => {
                                    setPendingDelete(b);
                                    setConfirmOpen(true);
                                  }}
                                  data-testid={`bucket-delete-${b.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="mt-4">
                        <Button
                          variant="outline"
                          className="w-full rounded-2xl font-extrabold bg-card/60"
                          onClick={() => {
                            setCreateCategory(c.key);
                            setCreateName("");
                            setCreateSortOrder((grouped[c.key]?.length ?? 0) * 10);
                            setCreateOpen(true);
                          }}
                          data-testid={`bucket-add-${c.key}`}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add {c.label} bucket
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-3xl border-border/70 shadow-[var(--shadow-2xl)] bg-card/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="text-2xl md:text-3xl" data-testid="bucket-create-title">
              Create bucket
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-extrabold text-muted-foreground mb-2">Category</p>
                <Select value={createCategory} onValueChange={(v) => setCreateCategory(v as BucketCategory)}>
                  <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="bucket-create-category">
                    <SelectValue placeholder="Pick category" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="spend" data-testid="bucket-create-category-spend">Spend</SelectItem>
                    <SelectItem value="save" data-testid="bucket-create-category-save">Save</SelectItem>
                    <SelectItem value="give" data-testid="bucket-create-category-give">Give</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-xs font-extrabold text-muted-foreground mb-2">Sort order</p>
                <Input
                  value={String(createSortOrder)}
                  onChange={(e) => setCreateSortOrder(Number(e.target.value))}
                  inputMode="numeric"
                  className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                  data-testid="bucket-create-sortOrder"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Bucket name</p>
              <Input
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g., Toys, Games, Big Goal, Charity"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="bucket-create-name"
              />
            </div>

            {createBucket.error ? (
              <div className="text-sm text-destructive font-bold" data-testid="bucket-create-error">
                {(createBucket.error as Error).message}
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-1">
              <Button
                variant="outline"
                className="rounded-2xl font-extrabold"
                onClick={() => setCreateOpen(false)}
                data-testid="bucket-create-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!accountId || !createName.trim()) return;
                  createBucket.mutate(
                    { accountId, category: createCategory, name: createName.trim(), sortOrder: createSortOrder },
                    { onSuccess: () => setCreateOpen(false) },
                  );
                }}
                disabled={createBucket.isPending || !accountId || !createName.trim()}
                className={cn(
                  "rounded-2xl font-extrabold h-12",
                  "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                  "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                  "hover:-translate-y-0.5 transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0",
                )}
                data-testid="bucket-create-submit"
              >
                {createBucket.isPending ? "Creating…" : "Create bucket"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-3xl border-border/70 shadow-[var(--shadow-2xl)] bg-card/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="text-2xl md:text-3xl" data-testid="bucket-edit-title">
              Edit bucket
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 grid gap-4">
            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Bucket name</p>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="bucket-edit-name"
              />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Sort order</p>
              <Input
                value={String(editSortOrder)}
                onChange={(e) => setEditSortOrder(Number(e.target.value))}
                inputMode="numeric"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="bucket-edit-sortOrder"
              />
            </div>

            {updateBucket.error ? (
              <div className="text-sm text-destructive font-bold" data-testid="bucket-edit-error">
                {(updateBucket.error as Error).message}
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-1">
              <Button
                variant="outline"
                className="rounded-2xl font-extrabold"
                onClick={() => setEditOpen(false)}
                data-testid="bucket-edit-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!edit) return;
                  updateBucket.mutate(
                    { id: edit.id, name: editName.trim(), sortOrder: editSortOrder },
                    { onSuccess: () => setEditOpen(false) },
                  );
                }}
                disabled={updateBucket.isPending || !edit || !editName.trim()}
                className={cn(
                  "rounded-2xl font-extrabold h-12",
                  "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                  "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                  "hover:-translate-y-0.5 transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0",
                )}
                data-testid="bucket-edit-submit"
              >
                {updateBucket.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this bucket?"
        description="Transactions will keep their history, but the bucket link may be removed."
        confirmText="Delete bucket"
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteBucket.mutate(
            { id: pendingDelete.id, accountId: pendingDelete.accountId },
            { onSuccess: () => setConfirmOpen(false) },
          );
        }}
        confirmTestId="bucket-delete-confirm"
        cancelTestId="bucket-delete-cancel"
      />
    </KidsBankShell>
  );
}
