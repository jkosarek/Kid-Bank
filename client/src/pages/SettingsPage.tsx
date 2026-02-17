import { useState, useEffect, useRef } from "react";
import { KidsBankShell } from "@/components/KidsBankShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAccounts, useUpdateAccount, useApplyInterest } from "@/hooks/use-accounts";
import { Settings, Percent, Zap, ListChecks, Wallet, ArrowRight, Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function SettingsPage() {
  const { data: accounts, isLoading } = useAccounts();
  const updateAccount = useUpdateAccount();
  const applyInterest = useApplyInterest();
  const { toast } = useToast();
  
  const [rates, setRates] = useState<Record<number, string>>({});
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const [pendingUploadAccountId, setPendingUploadAccountId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    window.location.href = href;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const accountId = pendingUploadAccountId;
    if (!file || !accountId) return;

    setUploadingId(accountId);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<any>(worksheet);

      const transactions = json.map(row => {
        // Handle different possible column names
        const memo = row.Memo || row.memo || row.Description || row.description || "Spreadsheet upload";
        const spend = parseFloat(String(row.Spend || row.spend || 0).replace(/[$,]/g, ""));
        const save = parseFloat(String(row.Save || row.save || 0).replace(/[$,]/g, ""));
        const give = parseFloat(String(row.Give || row.give || 0).replace(/[$,]/g, ""));

        return { memo, spend, save, give };
      }).filter(t => t.spend !== 0 || t.save !== 0 || t.give !== 0);

      if (transactions.length === 0) {
        throw new Error("No transactions found in spreadsheet. Ensure columns are named Memo, Spend, Save, Give.");
      }

      const res = await fetch(buildUrl(api.transactions.bulkUpload.path, { id: accountId }), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ transactions }),
      });

      if (!res.ok) throw new Error(await res.text());

      const result = await res.json();
      toast({
        title: "Upload successful",
        description: `Imported ${result.count} entries for ${accounts?.find(a => a.id === accountId)?.name}.`,
      });
      queryClient.invalidateQueries({ queryKey: [api.accounts.getDashboard.path, accountId] });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: err.message,
      });
    } finally {
      setUploadingId(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-bold">
              Manage interest rates, buckets, and import transactions.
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

                  <div className="pt-2">
                    <label className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider block mb-3">
                      Import Data
                    </label>
                    <div className="relative">
                      <Button
                        variant="outline"
                        className="w-full h-12 rounded-2xl font-bold border-dashed border-2 hover:bg-primary/5 hover:border-primary/40 transition-all group"
                        onClick={() => {
                          setPendingUploadAccountId(account.id);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                          fileInputRef.current?.click();
                        }}
                        disabled={uploadingId !== null}
                      >
                        {uploadingId === account.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2 text-muted-foreground group-hover:text-primary transition-colors" />
                        )}
                        Upload Spreadsheet (.xlsx)
                      </Button>
                    </div>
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
        <input
          type="file"
          accept=".xlsx, .xls, .csv"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileUpload}
        />
      </div>
    </KidsBankShell>
  );
}
