import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatPill({
  label,
  value,
  icon,
  tone = "primary",
  "data-testid": dataTestId,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: "primary" | "accent" | "mint" | "rose";
  "data-testid"?: string;
}) {
  const tones: Record<string, string> = {
    primary:
      "bg-gradient-to-br from-primary/15 via-primary/8 to-transparent border-primary/20 text-foreground",
    accent:
      "bg-gradient-to-br from-accent/18 via-accent/10 to-transparent border-accent/25 text-foreground",
    mint: "bg-gradient-to-br from-emerald-400/16 via-emerald-400/8 to-transparent border-emerald-400/25 text-foreground",
    rose: "bg-gradient-to-br from-rose-400/18 via-rose-400/8 to-transparent border-rose-400/25 text-foreground",
  };

  return (
    <div
      className={cn(
        "rounded-2xl border shadow-[var(--shadow-sm)]",
        "px-4 py-3 md:px-5 md:py-4",
        "transition-all duration-300 hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5",
        tones[tone],
      )}
      data-testid={dataTestId}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="mt-1 text-lg md:text-xl font-black">{value}</p>
        </div>
        {icon ? (
          <div className="h-10 w-10 rounded-2xl bg-card/55 border border-border/60 shadow-[var(--shadow-xs)] grid place-items-center">
            {icon}
          </div>
        ) : null}
      </div>
    </div>
  );
}
