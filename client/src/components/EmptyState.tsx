import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  "data-testid": dataTestId,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  "data-testid"?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border/70 bg-card/60 backdrop-blur",
        "shadow-[var(--shadow-md)] p-6 md:p-8 text-center",
      )}
      data-testid={dataTestId}
    >
      <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/18 via-accent/16 to-emerald-400/10 border border-border/60 shadow-[var(--shadow-sm)] grid place-items-center">
        {icon}
      </div>
      <h3 className="mt-4 text-xl md:text-2xl">{title}</h3>
      {description ? (
        <p className="mt-2 text-sm md:text-base text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
