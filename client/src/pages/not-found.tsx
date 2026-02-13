import { Link } from "wouter";
import { KidsBankShell } from "@/components/KidsBankShell";
import { Button } from "@/components/ui/button";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <KidsBankShell>
      <div className="float-in">
        <div className="rounded-3xl border border-border/70 bg-card/60 backdrop-blur shadow-[var(--shadow-lg)] p-8 md:p-10 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/18 via-accent/16 to-emerald-400/10 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
            <FileQuestion className="h-7 w-7 text-primary" />
          </div>
          <h2 className="mt-4 text-3xl md:text-4xl">Page not found</h2>
          <p className="mt-2 text-sm md:text-base text-muted-foreground font-bold">
            That page doesn’t exist. Let’s get you back to your bank.
          </p>

          <div className="mt-6 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl px-6 py-3 font-extrabold bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-[var(--shadow-lg)] shadow-primary/25 hover:shadow-[var(--shadow-xl)] hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200 ring-fancy"
              data-testid="notfound-go-dashboard"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </KidsBankShell>
  );
}
