import { PropsWithChildren, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Landmark,
  LayoutDashboard,
  ListChecks,
  Wallet,
  Sparkles,
  SunMoon,
  Settings,
} from "lucide-react";

function getStoredTheme(): "light" | "dark" | "system" {
  const v = localStorage.getItem("kidsbank.theme");
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

function applyTheme(theme: "light" | "dark" | "system") {
  const root = document.documentElement;
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;

  const shouldDark = theme === "dark" || (theme === "system" && systemDark);
  root.classList.toggle("dark", shouldDark);
}

export function KidsBankShell({ children }: PropsWithChildren) {
  const [location] = useLocation();

  useEffect(() => {
    const theme = getStoredTheme();
    applyTheme(theme);

    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    const handler = () => {
      if (getStoredTheme() === "system") applyTheme("system");
    };
    mql?.addEventListener?.("change", handler);
    return () => mql?.removeEventListener?.("change", handler);
  }, []);

  const toggleTheme = () => {
    const current = getStoredTheme();
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem("kidsbank.theme", next);
    applyTheme(next);
  };

  const nav = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/transactions", label: "Transactions", icon: ListChecks },
    { href: "/buckets", label: "Buckets", icon: Wallet },
    { href: "/accounts", label: "Accounts", icon: Landmark },
    { href: "/settings", label: "Settings", icon: Settings },
  ] as const;

  return (
    <div className="min-h-screen kidsbank-bg grain">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        <header className="float-in">
          <div className="flex items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/18 via-accent/16 to-emerald-400/10 border border-border/60 shadow-[var(--shadow-md)]" />
                <div className="absolute inset-0 grid place-items-center">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-xs md:text-sm text-muted-foreground">
                  KidsBank • tiny money, big lessons
                </p>
                <h1
                  className="text-2xl md:text-3xl lg:text-4xl leading-[1.05]"
                  data-testid="app-title"
                >
                  First Bank for Kids
                </h1>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={toggleTheme}
              className={cn(
                "rounded-xl border-border/70 bg-card/60 backdrop-blur hover:bg-card",
                "shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all duration-300",
              )}
              data-testid="toggle-theme"
            >
              <SunMoon className="h-4 w-4 mr-2" />
              Dark mode
            </Button>
          </div>

          <nav className="mt-5 md:mt-7">
            <div className="flex flex-wrap gap-2">
              {nav.map((item) => {
                const active = location === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold",
                      "transition-all duration-300 ring-fancy",
                      active
                        ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-[var(--shadow-lg)] shadow-primary/20"
                        : "bg-card/60 backdrop-blur border border-border/70 text-foreground shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5",
                    )}
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 transition-transform duration-300",
                        !active && "text-primary group-hover:rotate-[-8deg] group-hover:scale-110",
                      )}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </header>

        <main className="mt-6 md:mt-8">{children}</main>

        <footer className="mt-10 md:mt-14 text-xs text-muted-foreground">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p data-testid="footer-hint">
              Tip: use <span className="font-black text-foreground">Spend</span>,{" "}
              <span className="font-black text-foreground">Save</span>,{" "}
              <span className="font-black text-foreground">Give</span> to practice choices.
            </p>
            <p className="opacity-80">Built with love, math, and good habits.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
