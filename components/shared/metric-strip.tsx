import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MetricItem {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "warning" | "danger" | "brass" | "success";
}

const TONE_ICON: Record<NonNullable<MetricItem["tone"]>, string> = {
  default: "text-muted-foreground",
  warning: "text-warning",
  danger: "text-destructive",
  brass: "text-brass-foreground",
  success: "text-success",
};

export function MetricStrip({ items }: { items: MetricItem[] }) {
  return (
    <section
      aria-label="Indicadores"
      className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-xs sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex flex-col gap-2 bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {item.label}
              </p>
              {Icon ? (
                <Icon
                  className={cn("size-4 shrink-0", TONE_ICON[item.tone ?? "default"])}
                  strokeWidth={1.75}
                  aria-hidden
                />
              ) : null}
            </div>
            <p className="serif-display tabular text-[30px] leading-none text-foreground">
              {item.value}
            </p>
            {item.hint ? <p className="text-xs text-muted-foreground">{item.hint}</p> : null}
          </div>
        );
      })}
    </section>
  );
}
