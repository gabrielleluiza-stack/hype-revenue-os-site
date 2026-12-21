import {
  CircleCheck,
  CircleDashed,
  CircleX,
  TriangleAlert,
} from "lucide-react";

import { cn } from "@/lib/utils";

type Status = "on_track" | "at_risk" | "off_track" | "no_data";

export const VALUE_STATUS_STYLE: Record<
  Status,
  { label: string; icon: typeof CircleCheck; text: string; cell: string }
> = {
  on_track: {
    label: "Na meta",
    icon: CircleCheck,
    text: "text-status-on-track",
    cell: "bg-status-on-track/12 text-status-on-track",
  },
  at_risk: {
    label: "Atenção",
    icon: TriangleAlert,
    text: "text-status-at-risk",
    cell: "bg-status-at-risk/12 text-status-at-risk",
  },
  off_track: {
    label: "Fora da meta",
    icon: CircleX,
    text: "text-status-off-track",
    cell: "bg-status-off-track/12 text-status-off-track",
  },
  no_data: {
    label: "Sem valor",
    icon: CircleDashed,
    text: "text-status-no-data",
    cell: "bg-secondary text-status-no-data",
  },
};

/** Status de um valor diante da meta, com ícone e texto: nunca só cor (spec E2, tela 3). */
export function ValueStatusBadge({
  status,
  className,
}: {
  status: Status | null;
  className?: string;
}) {
  if (!status)
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        Sem meta
      </span>
    );
  const s = VALUE_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-current/30 bg-current/10 px-2.5 py-0.5 font-display text-xs font-medium",
        s.text,
        className,
      )}
    >
      <s.icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}

/** Legenda do painel: os quatro status e o que cada ícone quer dizer. */
export function ValueStatusLegend() {
  return (
    <ul
      className="flex flex-wrap gap-x-4 gap-y-2 text-xs"
      aria-label="Legenda dos status"
    >
      {(Object.keys(VALUE_STATUS_STYLE) as Status[]).map((k) => {
        const s = VALUE_STATUS_STYLE[k];
        return (
          <li
            key={k}
            className={cn(
              "inline-flex items-center gap-1 font-semibold",
              s.text,
            )}
          >
            <s.icon className="size-3.5" aria-hidden />
            {s.label}
          </li>
        );
      })}
      <li className="inline-flex items-center gap-1 text-muted-foreground">
        Célula sem ícone: sem meta cadastrada ou semana em andamento
      </li>
    </ul>
  );
}
