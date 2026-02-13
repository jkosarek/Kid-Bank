import { useMemo, useState } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAccounts, useCreateAccount } from "@/hooks/use-accounts";
import { useUsers } from "@/hooks/use-users";
import { Landmark, Plus, UserRound } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export default function AccountsPage() {
  const usersQ = useUsers();
  const accountsQ = useAccounts();
  const createAccount = useCreateAccount();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [ownerUserId, setOwnerUserId] = useState<string>("");

  const users = usersQ.data ?? [];
  const accounts = accountsQ.data ?? [];

  const ownerLabel = useMemo(() => {
    const u = users.find((x) => x.id === ownerUserId);
    return u?.displayName ?? "";
  }, [users, ownerUserId]);

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold" data-testid="accounts-subtitle">
              Create and switch kid accounts.
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl lg:text-5xl leading-[1.05]" data-testid="accounts-title">
              Accounts
            </h2>
          </div>

          <Button
            onClick={() => {
              setName("");
              setOwnerUserId(users[0]?.id ?? "");
              setOpen(true);
            }}
            className={cn(
              "h-12 rounded-2xl font-extrabold",
              "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
              "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
              "hover:-translate-y-0.5 transition-all duration-200",
            )}
            data-testid="accounts-create-open"
          >
            <Plus className="h-4 w-4 mr-2" />
            New account
          </Button>
        </div>

        {(usersQ.isLoading || accountsQ.isLoading) ? (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-3xl border border-border/70 bg-card/60 backdrop-blur p-6 shadow-[var(--shadow-md)] animate-pulse">
                <div className="h-5 w-40 bg-muted rounded" />
                <div className="mt-3 h-4 w-28 bg-muted rounded" />
                <div className="mt-6 h-10 w-full bg-muted rounded-2xl" />
              </div>
            ))}
          </div>
        ) : usersQ.error ? (
          <EmptyState
            icon={<UserRound className="h-6 w-6 text-primary" />}
            title="Couldn’t load users"
            description={(usersQ.error as Error).message}
            data-testid="users-error"
          />
        ) : accountsQ.error ? (
          <EmptyState
            icon={<Landmark className="h-6 w-6 text-primary" />}
            title="Couldn’t load accounts"
            description={(accountsQ.error as Error).message}
            data-testid="accounts-error"
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={<Landmark className="h-6 w-6 text-primary" />}
            title="No accounts yet"
            description="Create the first account for a kid — then start tracking Spend / Save / Give."
            action={
              <Button
                onClick={() => {
                  setName("");
                  setOwnerUserId(users[0]?.id ?? "");
                  setOpen(true);
                }}
                className="rounded-2xl font-extrabold"
                data-testid="accounts-empty-create"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create account
              </Button>
            }
            data-testid="accounts-empty"
          />
        ) : (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((a) => {
              const owner = users.find((u) => u.id === a.ownerUserId);
              return (
                <Card
                  key={a.id}
                  className="rounded-3xl border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all duration-300 hover:-translate-y-0.5"
                  data-testid={`account-card-${a.id}`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-2xl truncate" data-testid={`account-name-${a.id}`}>
                          {a.name}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground font-bold truncate" data-testid={`account-owner-${a.id}`}>
                          Owner: {owner?.displayName ?? a.ownerUserId}
                        </p>
                      </div>
                      <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-primary/18 via-accent/14 to-emerald-400/10 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
                        <Landmark className="h-5 w-5 text-primary" />
                      </div>
                    </div>

                    <div className="mt-5 flex gap-2">
                      <Button
                        variant="outline"
                        className="rounded-2xl font-extrabold bg-card/60 backdrop-blur border-border/70"
                        onClick={() => {
                          localStorage.setItem("kidsbank.activeAccountId", String(a.id));
                          window.location.href = "/";
                        }}
                        data-testid={`account-open-${a.id}`}
                      >
                        Open dashboard
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl border-border/70 shadow-[var(--shadow-2xl)] bg-card/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="text-2xl md:text-3xl" data-testid="account-create-title">
              Create a new account
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 grid gap-4">
            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Account name</p>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Mia, Jackson, Family Jar"
                className="h-12 rounded-2xl bg-card/60 backdrop-blur border-2 border-border/70 focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                data-testid="account-create-name"
              />
            </div>

            <div>
              <p className="text-xs font-extrabold text-muted-foreground mb-2">Owner user</p>
              <Select value={ownerUserId} onValueChange={setOwnerUserId}>
                <SelectTrigger className="h-12 rounded-2xl bg-card/60 backdrop-blur border-border/70 shadow-[var(--shadow-sm)]" data-testid="account-create-owner">
                  <SelectValue placeholder="Choose owner" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id} data-testid={`account-create-owner-${u.id}`}>
                      {u.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {ownerLabel ? (
                <p className="mt-2 text-xs text-muted-foreground font-bold" data-testid="account-create-owner-hint">
                  This account belongs to <span className="font-black text-foreground">{ownerLabel}</span>.
                </p>
              ) : null}
            </div>

            {createAccount.error ? (
              <div className="text-sm text-destructive font-bold" data-testid="account-create-error">
                {(createAccount.error as Error).message}
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-end pt-1">
              <Button
                variant="outline"
                className="rounded-2xl font-extrabold"
                onClick={() => setOpen(false)}
                data-testid="account-create-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!name.trim() || !ownerUserId) return;
                  createAccount.mutate(
                    { name: name.trim(), ownerUserId },
                    {
                      onSuccess: (created) => {
                        localStorage.setItem("kidsbank.activeAccountId", String(created.id));
                        setOpen(false);
                      },
                    },
                  );
                }}
                disabled={createAccount.isPending || !name.trim() || !ownerUserId}
                className={cn(
                  "rounded-2xl font-extrabold h-12",
                  "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                  "shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0",
                )}
                data-testid="account-create-submit"
              >
                {createAccount.isPending ? "Creating…" : "Create account"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </KidsBankShell>
  );
}
