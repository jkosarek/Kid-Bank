import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function clampToMoneyString(raw: string) {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");
  const dollars = parts[0] ?? "";
  const cents = parts[1] ?? "";

  if (parts.length <= 1) return dollars;
  return `${dollars}.${cents.slice(0, 2)}`;
}

export function dollarsToCents(dollars: string): number {
  const s = dollars.trim();
  if (!s) return 0;
  const normalized = s.replace(/,/g, "");
  const n = Number(normalized);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function centsToDollars(cents: number): string {
  const n = (cents ?? 0) / 100;
  return n.toFixed(2);
}

export function MoneyField({
  valueCents,
  onChangeCents,
  placeholder = "0.00",
  className,
  inputTestId,
}: {
  valueCents?: number;
  onChangeCents: (cents: number) => void;
  placeholder?: string;
  className?: string;
  inputTestId?: string;
}) {
  const [text, setText] = useState(() => centsToDollars(valueCents ?? 0));

  useEffect(() => {
    setText(centsToDollars(valueCents ?? 0));
  }, [valueCents]);

  const prefix = useMemo(() => "$", []);

  return (
    <div className={cn("relative", className)}>
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-extrabold text-muted-foreground">
        {prefix}
      </div>
      <Input
        value={text}
        onChange={(e) => {
          const next = clampToMoneyString(e.target.value);
          setText(next);
          onChangeCents(dollarsToCents(next));
        }}
        inputMode="decimal"
        placeholder={placeholder}
        className={cn(
          "h-12 rounded-xl pl-8 pr-4 text-base font-bold",
          "bg-card/70 backdrop-blur border-2 border-border/70",
          "focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all duration-200",
        )}
        data-testid={inputTestId}
      />
    </div>
  );
}
