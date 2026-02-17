import { useState, useEffect } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAccounts, useUpdateAccount, useApplyInterest } from "@/hooks/use-accounts";
import { Settings, Percent, Zap, ListChecks, Wallet, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const { data: accounts, isLoading } = useAccounts();
  const updateAccount = useUpdateAccount();
  const applyInterest = useApplyInterest();
  
  const [rates, setRates] = useState<Record<number, string>>({});

  useEffect(() => {
    if (accounts) {
      const initialRates: Record<number, string> = {};
      accounts.forEach(a => {
        initialRates[a.id] = a.interestRate || "10.00";
      });
      setRates(initialRates);
    }
  }, [accounts]);

  const handleUpdateRate = (id: number) => {
    const rate = rates[id];
    if (!rate) return;
    updateAccount.mutate({ id, updates: { interestRate: rate } });
  };

  const setActiveAndNavigate = (id: number, href: string) => {
    localStorage.setItem("kidsbank.activeAccountId", String(id));
    // wouter Link is better but we might need to force a refresh if the target page relies on local storage at mount
    window.location.href = href;
  };

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold">
              Manage interest rates, buckets, and view transactions.
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl lg:text-5xl leading-[1.05]">
              Settings
            </h2>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="h-48 animate-pulse bg-muted" />
            <Card className="h-48 animate-pulse bg-muted" />
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6">
            {(accounts ?? []).map((account) => (
              <Card key={account.id} className="rounded-3xl border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-md)] p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 grid place-items-center">
                    <Settings className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold">{account.name}</h3>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      className="rounded-2xl h-auto py-4 flex-col gap-2 font-bold bg-card/40 border-border/60 hover:bg-card hover:border-border transition-all"
                      onClick={() => setActiveAndNavigate(account.id, "/transactions")}
                    >
                      <ListChecks className="h-5 w-5 text-primary" />
                      View Transactions
                    </Button>
                    <Button
                      variant="outline"
                      className="rounded-2xl h-auto py-4 flex-col gap-2 font-bold bg-card/40 border-border/60 hover:bg-card hover:border-border transition-all"
                      onClick={() => setActiveAndNavigate(account.id, "/buckets")}
                    >
                      <Wallet className="h-5 w-5 text-emerald-500" />
                      Manage Buckets
                    </Button>
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider block mb-2">
                      Monthly Interest Rate (%)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          type="number"
                          step="0.1"
                          value={rates[account.id] || ""}
                          onChange={(e) => setRates(prev => ({ ...prev, [account.id]: e.target.value }))}
                          className="h-12 rounded-2xl pl-10 bg-card/60 border-2 border-border/70"
                          placeholder="10.00"
                        />
                        <Percent className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      </div>
                      <Button
                        onClick={() => handleUpdateRate(account.id)}
                        disabled={updateAccount.isPending}
                        className="h-12 rounded-2xl px-6 font-bold"
                        data-testid="input-interest-rate"
                      >
                        Save
                      </Button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border/40">
                    <label className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider block mb-3">
                      Parent Controls
                    </label>
                    <Button
                      onClick={() => applyInterest.mutate(account.id)}
                      disabled={applyInterest.isPending}
                      variant="outline"
                      className="w-full h-12 rounded-2xl font-bold bg-primary/5 border-primary/20 text-primary hover:bg-primary/10 transition-colors"
                      data-testid="button-apply-interest"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      Apply Monthly Interest Now
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </KidsBankShell>
  );
}
