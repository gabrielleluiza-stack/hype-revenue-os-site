import { CircleAlert, CircleCheck, CircleDot, CircleSlash, CircleX } from "lucide-react";

import { cn } from "@/lib/utils";

type Status = "on_track" | "off_track" | "done" | "not_done" | "canceled";

const STYLE: Record<Status, { label: string; icon: typeof CircleDot; className: string }> = {
  on_track: { label: "No rumo", icon: CircleDot, className: "border-status-on-track/30 bg-status-on-track/10 text-status-on-track" },
  off_track: { label: "Fora do rumo", icon: CircleAlert, className: "border-status-off-track/30 bg-status-off-track/10 text-status-off-track" },
  done: { label: "Concluída", icon: CircleCheck, className: "border-status-on-track bg-status-on-track text-background" },
  not_done: { label: "Não concluída", icon: CircleX, className: "border-status-off-track bg-status-off-track text-background" },
  canceled: { label: "Cancelada", icon: CircleSlash, className: "border-border-strong text-status-no-data" },
};

/** Status de prioridade com ícone e texto: nunca só cor (spec E2, acessibilidade). */
export function PriorityStatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STYLE[status];
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 font-display text-xs font-medium", s.className, className)}>
      <s.icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}
