import { CircleCheck, CircleDashed, CircleDot, CircleSlash, CircleX } from "lucide-react";

import { ValueStatusBadge } from "@/components/metrics/value-status";
import type { GoalStatus } from "@/domains/execution";
import type { GoalProgress } from "@/domains/metrics";
import { cn } from "@/lib/utils";

const STYLE: Record<GoalStatus, { label: string; icon: typeof CircleDot; className: string }> = {
  draft: { label: "Rascunho", icon: CircleDashed, className: "border-status-no-data text-status-no-data" },
  active: { label: "Ativo", icon: CircleDot, className: "border-border-strong bg-secondary text-secondary-foreground" },
  achieved: { label: "Atingido", icon: CircleCheck, className: "border-status-on-track bg-status-on-track text-background" },
  not_achieved: { label: "Não atingido", icon: CircleX, className: "border-status-off-track bg-status-off-track text-background" },
  canceled: { label: "Cancelado", icon: CircleSlash, className: "border-status-no-data text-status-no-data" },
};

/** Estado do objetivo (decisão humana), com ícone e texto: nunca só cor. */
export function GoalStatusBadge({ status, className }: { status: GoalStatus; className?: string }) {
  const s = STYLE[status];
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 font-display text-xs font-medium", s.className, className)}>
      <s.icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}

/** RN-EXE-027: status derivado da métrica, só enquanto o objetivo está ativo. */
export function GoalProgressLine({ progress, compact = false }: { progress: GoalProgress | null; compact?: boolean }) {
  if (!progress) return null;
  if (progress.restricted)
    return <p className="text-xs text-muted-foreground">{progress.metricName} ({progress.subjectLabel}): seu papel não vê os valores deste sujeito.</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <ValueStatusBadge status={progress.status} />
      <span>
        <span className="font-semibold">{progress.metricName}</span>
        {progress.value ? ` ${progress.value}` : " sem valor lançado"}
        {progress.target ? ` · meta ${progress.target}` : ""}
        {!compact && progress.valuePeriod ? ` · ${progress.valuePeriod}` : ""}
      </span>
      {!compact && progress.finalTarget && progress.finalTarget !== progress.target && (
        <span className="text-muted-foreground">Meta do período final: {progress.finalTarget}</span>
      )}
    </div>
  );
}
