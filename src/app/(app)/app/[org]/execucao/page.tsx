import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, ChevronRight, Copy, Flag, Plus } from "lucide-react";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import { requireOrgContext } from "@/core/tenant/context";
import { PRIORITY_LEVEL_LABEL, executionQueries, type PriorityLevel } from "@/domains/execution";
import { orgQueries } from "@/domains/org";

export const metadata: Metadata = { title: "Execução" };

const LEVELS: PriorityLevel[] = ["company", "department", "team", "individual"];
const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const CYCLE_STATUS = { planned: "Planejado", active: "Ativo", closed: "Encerrado" } as const;

export default async function ExecucaoPage({ params, searchParams }: PageProps<"/app/[org]/execucao">) {
  const { org } = await params;
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const { authz } = await requireOrgContext(org);
  const { cycles, cycle, priorities, canCreate } = executionQueries.cycleOverview(authz, {
    cycleId: pick("ciclo"),
    teamId: pick("equipe"),
    ownerUserId: pick("responsavel"),
  });
  const teams = orgQueries.structure(authz).flatMap((d) => d.teams.map((t) => ({ id: t.id, name: t.name })));
  const owners = [...new Map(executionQueries.cycleOverview(authz, { cycleId: cycle?.id }).priorities.map((p) => [p.ownerUserId, p.ownerName])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1], "pt-BR"),
  );
  const base = `/app/${org}/execucao`;
  const filtered = Boolean(pick("equipe") || pick("responsavel"));

  if (!cycle) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-8">
        <h2 className="text-xl font-bold">Nenhum ciclo trimestral ainda</h2>
        <p className="text-muted-foreground">O planejamento trimestral cria o primeiro ciclo.</p>
        <Button asChild>
          <Link href={`${base}/planejamento`}>Abrir planejamento</Link>
        </Button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">
            Prioridades Trimestrais · {cycle.name}{" "}
            <span className="text-base font-medium text-muted-foreground">({CYCLE_STATUS[cycle.status]})</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            {fmt(cycle.startsOn)} a {fmt(cycle.endsOn)} · {priorities.length} prioridade(s)
            {filtered ? " com os filtros" : ""}
          </p>
        </div>
        {canCreate && cycle.status !== "closed" && (
          <Button asChild>
            <Link href={`${base}/prioridades/nova?ciclo=${cycle.id}`}>
              <Plus aria-hidden />
              Nova prioridade
            </Link>
          </Button>
        )}
      </div>

      {/* Filtros por GET: funcionam sem JavaScript e ficam no endereço, para compartilhar. */}
      <form method="get" className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Ciclo
          <NativeSelect name="ciclo" defaultValue={cycle.id}>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({CYCLE_STATUS[c.status].toLowerCase()})
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Equipe
          <NativeSelect name="equipe" defaultValue={pick("equipe") ?? ""}>
            <option value="">Todas</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Responsável
          <NativeSelect name="responsavel" defaultValue={pick("responsavel") ?? ""}>
            <option value="">Todos</option>
            {owners.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <Button type="submit" variant="outline">
          Filtrar
        </Button>
      </form>

      {priorities.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-8">
          <h3 className="text-lg font-bold">{filtered ? "Nenhuma prioridade com estes filtros" : "Nenhuma prioridade neste trimestre"}</h3>
          <div className="flex flex-wrap gap-2">
            {filtered && (
              <Button asChild variant="outline">
                <Link href={`${base}?ciclo=${cycle.id}`}>Limpar filtros</Link>
              </Button>
            )}
            {canCreate && cycle.status !== "closed" && (
              <Button asChild>
                <Link href={`${base}/prioridades/nova?ciclo=${cycle.id}`}>Criar prioridade</Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href={`${base}/planejamento`}>Abrir planejamento</Link>
            </Button>
          </div>
        </section>
      ) : (
        LEVELS.map((level) => {
          const group = priorities.filter((p) => p.level === level);
          if (!group.length) return null;
          return (
            <section key={level} aria-labelledby={`nivel-${level}`} className="flex flex-col gap-3">
              <h3 id={`nivel-${level}`} className="font-display text-lg font-bold">
                {PRIORITY_LEVEL_LABEL[level]} <span className="text-muted-foreground">({group.length})</span>
              </h3>
              <ul className="divide-y rounded-2xl border">
                {group.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`${base}/prioridades/${p.id}`}
                      className="flex flex-col gap-2 p-4 transition hover:bg-secondary md:grid md:grid-cols-[minmax(0,2.5fr)_minmax(0,1.2fr)_auto_auto] md:items-center md:gap-4"
                    >
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="font-semibold">{p.title}</span>
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                          {p.unitName && <span>{p.unitName}</span>}
                          {p.milestones.total > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Flag className="size-3.5" aria-hidden />
                              {p.milestones.done}/{p.milestones.total} marcos
                            </span>
                          )}
                          {p.copiedFromId && (
                            <span className="inline-flex items-center gap-1">
                              <Copy className="size-3.5" aria-hidden />
                              Veio do ciclo anterior
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="text-sm">{p.ownerName}</span>
                      <span className="flex flex-wrap items-center gap-2">
                        <PriorityStatusBadge status={p.status} />
                        {p.stale && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">
                            <CalendarClock className="size-3.5" aria-hidden />
                            {p.daysSinceUpdate ?? "Sem"} dias sem atualização
                          </span>
                        )}
                      </span>
                      <ChevronRight className="hidden size-4 text-muted-foreground md:block" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
