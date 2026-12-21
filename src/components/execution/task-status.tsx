import { Ban, CircleCheck, CircleDashed, CircleDot, OctagonPause } from "lucide-react";

import { cn } from "@/lib/utils";

type Status = "open" | "in_progress" | "blocked" | "done" | "canceled";

const STYLE: Record<Status, { label: string; icon: typeof CircleDot; className: string }> = {
  open: { label: "Aberta", icon: CircleDashed, className: "border-border-strong bg-secondary text-secondary-foreground" },
  in_progress: { label: "Em andamento", icon: CircleDot, className: "border-status-on-track/30 bg-status-on-track/10 text-status-on-track" },
  blocked: { label: "Bloqueada", icon: OctagonPause, className: "border-status-at-risk/30 bg-status-at-risk/10 text-status-at-risk" },
  done: { label: "Concluída", icon: CircleCheck, className: "border-status-on-track bg-status-on-track text-background" },
  canceled: { label: "Cancelada", icon: Ban, className: "border-border-strong text-status-no-data" },
};

/** Status de tarefa com ícone e texto: nunca só cor (spec E2, acessibilidade). */
export function TaskStatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STYLE[status];
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 font-display text-xs font-medium", s.className, className)}>
      <s.icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}
