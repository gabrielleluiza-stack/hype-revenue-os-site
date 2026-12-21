import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, CircleAlert, Copy, ListChecks } from "lucide-react";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { PRIORITY_LEVEL_LABEL, executionQueries } from "@/domains/execution";

import {
  addMilestoneAction,
  closePriorityAction,
  reopenPriorityAction,
  toggleMilestoneAction,
  updatePriorityStatusAction,
} from "../../actions";
import { AddMilestoneForm, ClosePriorityForm, MilestoneToggle, ReopenPriorityForm, StatusUpdateForm } from "../../_components/priority-actions";

export const metadata: Metadata = { title: "Prioridade" };

const fmt = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("pt-BR");

export default async function PrioridadePage({ params, searchParams }: PageProps<"/app/[org]/execucao/prioridades/[priorityId]">) {
  const { org, priorityId } = await params;
  const { criada, aviso } = await searchParams;
  const { authz } = await requireOrgContext(org);
  // Outra organização ou fora do escopo de leitura: 404 (ADR-004).
  const p = executionQueries.priority(authz, priorityId);
  if (!p) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/execucao?ciclo=${p.cycle.id}`} className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft className="size-4" aria-hidden />
        Prioridades de {p.cycle.name}
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityStatusBadge status={p.status} />
          <Badge variant="outline">{PRIORITY_LEVEL_LABEL[p.level]}</Badge>
          {p.unitName && <Badge variant="outline">{p.unitName}</Badge>}
          {p.stale && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">
              <CalendarClock className="size-3.5" aria-hidden />
              {p.daysSinceUpdate ?? "Sem"} dias sem atualização
            </span>
          )}
        </div>
        <h2 className="text-2xl font-bold">{p.title}</h2>
        <p className="text-sm text-muted-foreground">
          Responsável: <strong className="text-foreground">{p.ownerName}</strong> · Prazo {fmt(p.dueOn)}
        </p>
        {p.copiedFromId && (
          <Link href={`/app/${org}/execucao/prioridades/${p.copiedFromId}`} className="inline-flex items-center gap-1 text-sm underline">
            <Copy className="size-3.5" aria-hidden />
            Ver a original, do ciclo anterior
          </Link>
        )}
      </header>

      {criada === "1" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Prioridade criada.
        </p>
      )}
      {typeof aviso === "string" && (
        <p role="note" className="rounded-xl border-2 border-primary/50 bg-accent px-4 py-3 text-sm font-medium">
          {aviso}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="criterio" className="flex flex-col gap-2 rounded-2xl border p-5">
            <h3 id="criterio" className="font-bold">
              Critério de sucesso
            </h3>
            <p>{p.successCriteria}</p>
            {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
            {p.closeNote && (
              <p className="text-sm">
                <strong>Nota de encerramento:</strong> {p.closeNote}
              </p>
            )}
          </section>

          <section aria-labelledby="marcos" className="flex flex-col gap-3 rounded-2xl border p-5">
            <h3 id="marcos" className="font-bold">
              Marcos ({p.milestones.done}/{p.milestones.total})
            </h3>
            {p.milestoneList.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem marcos. Marcos dividem o trimestre em entregas menores.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {p.milestoneList.map((m) => (
                  <li key={m.id} className="flex items-center gap-2">
                    <MilestoneToggle action={toggleMilestoneAction.bind(null, org)} milestoneId={m.id} title={m.title} done={m.done} enabled={p.can.update} />
                    <span className={m.done ? "text-muted-foreground line-through" : ""}>{m.title}</span>
                    <span className="ml-auto text-sm text-muted-foreground">{fmt(m.dueOn)}</span>
                  </li>
                ))}
              </ul>
            )}
            {p.can.update && <AddMilestoneForm action={addMilestoneAction.bind(null, org)} priorityId={p.id} min={p.cycle.startsOn} max={p.cycle.endsOn} />}
          </section>

          <section aria-labelledby="linha-do-tempo" className="flex flex-col gap-3 rounded-2xl border p-5">
            <h3 id="linha-do-tempo" className="font-bold">
              Atualizações
            </h3>
            {p.updates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma atualização ainda.</p>
            ) : (
              <ol className="flex flex-col gap-4 border-l-2 pl-4">
                {p.updates.map((u) => (
                  <li key={u.id} className="flex flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      {fmt(u.createdAt)} · {u.authorName}
                      <PriorityStatusBadge status={u.status} />
                    </span>
                    {u.note && <span>{u.note}</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* No celular, as ações vêm antes do histórico: atualizar é o uso mais comum. */}
        <aside className="order-first flex flex-col gap-4 lg:order-none">
          {p.can.update && <StatusUpdateForm action={updatePriorityStatusAction.bind(null, org)} priorityId={p.id} current={p.status} />}
          {p.can.update && (
            <section aria-labelledby="desdobrar" className="flex flex-col gap-3 rounded-2xl border p-5">
              <h3 id="desdobrar" className="text-lg font-bold">
                Desdobrar
              </h3>
              <p className="text-sm text-muted-foreground">Um problema para a equipe discutir vira issue; um passo concreto vira tarefa (RN-EXE-024).</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`/app/${org}/execucao/issues/nova?prioridade=${p.id}`}>
                    <CircleAlert aria-hidden />
                    Registrar issue
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/app/${org}/tarefas/nova?prioridade=${p.id}`}>
                    <ListChecks aria-hidden />
                    Nova tarefa
                  </Link>
                </Button>
              </div>
            </section>
          )}
          {p.can.close && <ClosePriorityForm action={closePriorityAction.bind(null, org)} priorityId={p.id} />}
          {p.can.reopen && <ReopenPriorityForm action={reopenPriorityAction.bind(null, org)} priorityId={p.id} />}
          {!p.can.update && !p.can.close && !p.can.reopen && (
            <p className="rounded-2xl border p-5 text-sm text-muted-foreground">
              {p.cycle.status === "closed"
                ? "O ciclo desta prioridade está encerrado: ela fica só para consulta."
                : "Você acompanha esta prioridade. Atualizar e encerrar cabem ao responsável e a quem tem o escopo da unidade."}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
