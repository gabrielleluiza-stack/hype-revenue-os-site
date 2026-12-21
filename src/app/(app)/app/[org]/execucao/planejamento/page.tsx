import type { Metadata } from "next";
import Link from "next/link";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { activateCycleAction, closeCycleAction } from "../actions";
import { ActivateCycleForm, CloseCycleForm } from "../_components/cycle-forms";
import { moveIssueAction } from "../issues/actions";
import { ToQuarterlyButton } from "../issues/_components/issue-forms";

export const metadata: Metadata = { title: "Planejamento trimestral" };

const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR");

export default async function PlanejamentoPage({ params }: PageProps<"/app/[org]/execucao/planejamento">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const plan = executionQueries.planning(authz);
  const oldIssues = executionQueries.oldWeeklyIssues(authz);
  const base = `/app/${org}/execucao`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="encerrar" className="flex flex-col gap-4 rounded-2xl border p-6">
        <h2 id="encerrar" className="text-xl font-bold">
          {plan.active ? `Encerrar ${plan.active.name}` : "Nenhum ciclo ativo"}
        </h2>
        {plan.active && (
          <>
            <p className="text-sm text-muted-foreground">
              {fmt(plan.active.startsOn)} a {fmt(plan.active.endsOn)}. Para encerrar, toda prioridade precisa estar concluída, não
              concluída ou cancelada.
            </p>
            {plan.pending.length > 0 ? (
              <div className="flex flex-col gap-3">
                <p className="font-semibold">{plan.pending.length} prioridade(s) ainda aberta(s):</p>
                <ul className="divide-y rounded-xl border">
                  {plan.pending.map((p) => (
                    <li key={p.id} className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <Link href={`${base}/prioridades/${p.id}`} className="font-medium underline-offset-4 hover:underline">
                        {p.title}
                      </Link>
                      <span className="flex items-center gap-2 text-sm text-muted-foreground">
                        {p.ownerName}
                        <PriorityStatusBadge status={p.status} />
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-muted-foreground">Abra cada uma para encerrar com a nota de resultado.</p>
              </div>
            ) : plan.canManage ? (
              <CloseCycleForm action={closeCycleAction.bind(null, org)} cycleId={plan.active.id} cycleName={plan.active.name} notDone={plan.notDone} />
            ) : (
              <p className="text-sm">Todas as prioridades estão fechadas. A administração pode encerrar o ciclo.</p>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="proximos" className="flex flex-col gap-4 rounded-2xl border p-6">
        <h2 id="proximos" className="text-xl font-bold">
          Próximo ciclo
        </h2>
        {plan.planned.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            O próximo ciclo aparece como planejado 21 dias antes do fim do ciclo ativo, ou ao encerrá-lo.
          </p>
        ) : (
          plan.planned.map((c) => (
            <div key={c.id} className="flex flex-col gap-3">
              <p>
                <strong>{c.name}</strong>: {fmt(c.startsOn)} a {fmt(c.endsOn)} (planejado)
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`${base}?ciclo=${c.id}`}>Ver prioridades</Link>
                </Button>
                {plan.canCreate && (
                  <Button asChild variant="outline">
                    <Link href={`${base}/prioridades/nova?ciclo=${c.id}`}>Planejar prioridades</Link>
                  </Button>
                )}
              </div>
              {plan.canManage && !plan.active && <ActivateCycleForm action={activateCycleAction.bind(null, org)} cycleId={c.id} cycleName={c.name} />}
            </div>
          ))
        )}
        {plan.closed.length > 0 && (
          <div className="flex flex-col gap-2 border-t pt-4">
            <h3 className="font-semibold">Ciclos encerrados</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {plan.closed.map((c) => (
                <li key={c.id}>
                  <Link href={`${base}?ciclo=${c.id}`} className="underline">
                    {c.name}
                  </Link>{" "}
                  ({fmt(c.startsOn)} a {fmt(c.endsOn)})
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="issues-antigas" className="flex flex-col gap-4 rounded-2xl border p-6 lg:col-span-2">
        <h2 id="issues-antigas" className="text-xl font-bold">
          Issues semanais com mais de 30 dias
        </h2>
        {oldIssues.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma issue semanal aberta há mais de 30 dias.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Se não cabem na reunião semanal, talvez sejam assunto do trimestre (RN-EXE-033).
            </p>
            <ul className="divide-y rounded-xl border">
              {oldIssues.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <span className="flex flex-col">
                    <Link href={`${base}/issues/${i.id}`} className="font-medium underline-offset-4 hover:underline">
                      {i.title}
                    </Link>
                    <span className="text-sm text-muted-foreground">
                      {i.teamName} · aberta há {i.ageDays} dias
                    </span>
                  </span>
                  {i.canMove && <ToQuarterlyButton action={moveIssueAction.bind(null, org)} issueId={i.id} teamId={i.teamId} title={i.title} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
