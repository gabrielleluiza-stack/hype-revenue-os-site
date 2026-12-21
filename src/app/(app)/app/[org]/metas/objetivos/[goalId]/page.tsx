import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Plus } from "lucide-react";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { GOAL_TYPE_LABEL, executionQueries } from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

import { activateGoalAction, closeGoalAction, linkPriorityAction, reopenGoalAction } from "../actions";
import { ActivateGoalForm, CloseGoalForm, LinkPriorityForm, ReopenGoalForm, UnlinkPriorityButton } from "../_components/goal-forms";
import { GoalProgressLine, GoalStatusBadge } from "../_components/goal-status";

export const metadata: Metadata = { title: "Objetivo" };

const DONE: Record<string, string> = {
  criado: "Objetivo criado.",
  salvo: "Objetivo salvo.",
  ativado: "Objetivo ativado.",
  fechado: "Objetivo fechado. O motivo ficou registrado.",
  reaberto: "Objetivo reaberto.",
  ligada: "Prioridade ligada a este objetivo.",
  desligada: "Prioridade desligada deste objetivo.",
};

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Detalhe do objetivo (HU-EXE-13, RN-EXE-027). Fora do escopo de leitura: 404. */
export default async function ObjetivoPage({ params, searchParams }: PageProps<"/app/[org]/metas/objetivos/[goalId]">) {
  const { org, goalId } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const d = executionQueries.goal(authz, goalId);
  if (!d) notFound();
  const g = d.goal;
  const base = `/app/${org}/metas/objetivos`;
  const progress = g.metricId ? metricsQueries.goalProgress(authz, { metricId: g.metricId, subject: g.subject, endsOn: g.endsOn }) : null;
  const done = typeof sp.feito === "string" ? DONE[sp.feito] : undefined;
  const open = g.status === "draft" || g.status === "active";

  return (
    <div className="flex flex-col gap-6">
      <Link href={base} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar aos objetivos
      </Link>
      {done && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          {done}
        </p>
      )}

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-2xl font-bold">{g.title}</h2>
          <div className="flex items-center gap-2">
            <GoalStatusBadge status={g.status} />
            {d.canEdit && (
              <Button asChild variant="outline" size="icon">
                <Link href={`${base}/${g.id}/editar`}>
                  <Pencil aria-hidden />
                  <span className="sr-only">Editar objetivo</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          {GOAL_TYPE_LABEL[g.goalType]} · {g.unitLabel} · responsável {g.ownerName} · {day(g.startsOn)} a {day(g.endsOn)}
        </p>
        {g.description && <p>{g.description}</p>}
        {d.parent && (
          <p className="text-sm">
            Desdobra:{" "}
            <Link href={`${base}/${d.parent.id}`} className="font-semibold hover:underline">
              {d.parent.title}
            </Link>
          </p>
        )}
      </header>

      <section aria-labelledby="medicao" className="flex flex-col gap-2 rounded-2xl border p-5">
        <h3 id="medicao" className="font-bold">
          Como medimos
        </h3>
        {progress && (
          <>
            {open ? <GoalProgressLine progress={progress} /> : <p className="text-sm">Métrica: {progress.metricName} ({progress.subjectLabel})</p>}
            {open && <p className="text-xs text-muted-foreground">Status derivado da métrica. O objetivo só fecha por decisão de quem gerencia.</p>}
          </>
        )}
        {g.successCriteria && <p className="text-sm">Critério de sucesso: {g.successCriteria}</p>}
        {!open && g.statusReason && (
          <p className="text-sm">
            Fechado {g.closedAt ? `em ${day(g.closedAt)}` : ""} {g.closedByName ? `por ${g.closedByName}` : ""}: {g.statusReason}
          </p>
        )}
      </section>

      <section aria-labelledby="desdobramentos" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="desdobramentos" className="text-lg font-bold">
            Desdobramentos
          </h3>
          {d.canAddChild && (
            <Button asChild variant="outline">
              <Link href={`${base}/novo?pai=${g.id}`}>
                <Plus aria-hidden />
                Desdobrar
              </Link>
            </Button>
          )}
        </div>
        {d.children.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum objetivo abaixo deste.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {d.children.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <Link href={`${base}/${c.id}`} className="font-semibold hover:underline">
                  {c.title}
                </Link>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  {c.unitLabel} · {c.ownerName}
                  <GoalStatusBadge status={c.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="prioridades" className="flex flex-col gap-3">
        <h3 id="prioridades" className="text-lg font-bold">
          Prioridades ligadas
        </h3>
        {d.priorities.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma prioridade ligada a este objetivo.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {d.priorities.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex flex-col gap-1">
                  <Link href={`/app/${org}/execucao/prioridades/${p.id}`} className="font-semibold hover:underline">
                    {p.title}
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    {p.cycleName} · {p.ownerName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <PriorityStatusBadge status={p.status} />
                  {p.canUnlink && <UnlinkPriorityButton action={linkPriorityAction.bind(null, org)} goalId={g.id} priorityId={p.id} title={p.title} />}
                </div>
              </li>
            ))}
          </ul>
        )}
        {open && d.linkable.length > 0 && (
          <div className="max-w-xl rounded-2xl border p-5">
            <LinkPriorityForm
              action={linkPriorityAction.bind(null, org)}
              goalId={g.id}
              options={d.linkable.map((p) => ({ value: p.id, label: `${p.title} (${p.cycleName})${p.linkedElsewhere ? ", hoje ligada a outro objetivo" : ""}` }))}
            />
          </div>
        )}
      </section>

      {(d.canActivate || d.canClose || d.canReopen) && (
        <section aria-labelledby="estado" className="flex max-w-xl flex-col gap-3 rounded-2xl border p-5">
          <h3 id="estado" className="font-bold">
            Estado do objetivo
          </h3>
          {d.canActivate && <ActivateGoalForm action={activateGoalAction.bind(null, org)} goalId={g.id} />}
          {d.canClose && <CloseGoalForm action={closeGoalAction.bind(null, org)} goalId={g.id} />}
          {d.canReopen && <ReopenGoalForm action={reopenGoalAction.bind(null, org)} goalId={g.id} />}
        </section>
      )}
    </div>
  );
}
