import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "~/components/ui/card";
import { cn } from "~/lib/cn";

export type StatTone = "ok" | "warn" | "bad" | "info" | "neutral";

const iconTone: Record<StatTone, string> = {
  ok: "bg-accbg text-acc",
  warn: "bg-warnbg text-warn",
  bad: "bg-badbg text-bad",
  info: "bg-infobg text-info",
  neutral: "bg-soft text-mute",
};

interface StatCardProps {
  label: string;
  title: ReactNode;
  subtitle?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  footerLabel: string;
  footer: ReactNode;
}

export function StatCard({ label, title, subtitle, icon: Icon, tone = "neutral", footerLabel, footer }: StatCardProps) {
  return (
    <Card className="flex flex-col justify-between gap-4 transition-[border-color,box-shadow] hover:border-acc/35 hover:shadow-[0_4px_12px_-6px_rgba(18,21,28,0.12)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-mute text-[11px] font-semibold tracking-wider uppercase">{label}</p>
          <p className="mt-1.5 truncate text-lg font-bold tracking-tight tabular-nums">{title}</p>
          {subtitle && <p className="text-mute mt-0.5 truncate font-mono text-xs">{subtitle}</p>}
        </div>
        <div className={cn("grid size-10 shrink-0 place-items-center rounded-xl border border-current/10", iconTone[tone])}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </div>
      </div>
      <div className="border-line text-mute flex items-center justify-between border-t pt-3 text-xs">
        <span>{footerLabel}</span>
        {footer}
      </div>
    </Card>
  );
}
