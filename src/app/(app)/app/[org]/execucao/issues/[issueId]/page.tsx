import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";

import { TaskStatusBadge } from "@/components/execution/task-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { ISSUE_HORIZON_LABEL, ISSUE_STATUS_LABEL, RESOLUTION_TASK_SLOTS, executionQueries } from "@/domains/execution";

import { dropIssueAction, moveIssueAction, reopenIssueAction, resolveIssueAction, setIssueRankAction } from "../actions";
import { MoveIssueForm, RankForm, ReasonForm, ResolveIssueForm } from "../_components/issue-forms";

export const metadata: Metadata = { title: "Issue" };

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

const DONE: Record<string, string> = { resolvida: "Issue resolvida.", descartada: "Issue descartada.", reaberta: "Issue reaberta." };

/** Detalhe da issue: resolver com ações (RN-EXE-032), descartar, reabrir (RN-EXE-034), mover (RN-EXE-030). Fora do escopo: 404. */
export default async function IssuePage({ params, searchParams }: PageProps<"/app/[org]/execucao/issues/[issueId]">) {
  const { org, issueId } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const i = executionQueries.issue(authz, issueId);
  if (!i) notFound();
  const back = `/app/${org}/execucao/issues?equipe=${i.teamId}`;

  return (
    <div className="flex flex-col gap-6">
      <Link href={back} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar às issues de {i.teamName}
      </Link>
      {typeof sp.feito === "string" && sp.feito in DONE && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          {DONE[sp.feito]}
          {sp.feito === "resolvida" && typeof sp.tarefas === "string" ? ` ${sp.tarefas} tarefa(s) criada(s).` : ""}
        </p>
      )}
      {sp.criada === "1" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Issue registrada na lista {ISSUE_HORIZON_LABEL[i.horizon].toLowerCase()} de {i.teamName}.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold">{ISSUE_STATUS_LABEL[i.status]}</span>
              <span className="rounded-full border px-2.5 py-0.5 text-xs">Lista {ISSUE_HORIZON_LABEL[i.horizon].toLowerCase()}</span>
              {i.rank && <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">Top {i.rank}</span>}
            </div>
            <h2 className="text-2xl font-bold">{i.title}</h2>
            <p className="text-sm text-muted-foreground">
              {i.teamName} · registrada por {i.raisedBy} em {day(i.createdAt)}
              {i.ownerName ? ` · contexto com ${i.ownerName}` : ""}
            </p>
          </header>

          {i.description && <p className="max-w-prose whitespace-pre-line">{i.description}</p>}
          {i.priority && (
            <p className="text-sm">
              Ligada à prioridade{" "}
              <Link href={`/app/${org}/execucao/prioridades/${i.priority.id}`} className="font-semibold underline">
                {i.priority.title}
              </Link>
              .
            </p>
          )}
          {i.resolution && (
            <section className="rounded-2xl border p-5">
              <h3 className="font-bold">{i.status === "resolved" ? "Resolução" : "Motivo do descarte"}</h3>
              <p className="whitespace-pre-line">{i.resolution}</p>
              {i.resolvedBy && <p className="mt-1 text-sm text-muted-foreground">Por {i.resolvedBy}</p>}
            </section>
          )}

          <section aria-labelledby="tarefas" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 id="tarefas" className="text-lg font-bold">
                Tarefas da issue
              </h3>
              {i.can.createTask && i.status === "open" && (
                <Button asChild variant="outline">
                  <Link href={`/app/${org}/tarefas/nova?issue=${i.id}`}>
                    <Plus aria-hidden />
                    Nova tarefa
                  </Link>
                </Button>
              )}
            </div>
            {i.taskList.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma tarefa ligada.</p>
            ) : (
              <ul className="divide-y rounded-2xl border">
                {i.taskList.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                    <span className="flex flex-col">
                      <Link href={`/app/${org}/tarefas/${t.id}`} className="font-semibold hover:underline">
                        {t.title}
                      </Link>
                      <span className="text-sm text-muted-foreground">
                        {t.assignee} · prazo {day(t.dueOn)}
                      </span>
                    </span>
                    <TaskStatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          {i.can.resolve && (
            <>
              <div className="flex flex-col gap-2 rounded-2xl border p-5">
                <h3 className="text-lg font-bold">Top 3</h3>
                {i.horizon === "weekly" ? (
                  <>
                    <RankForm action={setIssueRankAction.bind(null, org)} issueId={i.id} rank={i.rank} title={i.title} />
                    {i.ranksTaken.length > 0 && (
                      <ul className="text-xs text-muted-foreground">
                        {i.ranksTaken
                          .sort((a, b) => a.rank - b.rank)
                          .map((r) => (
                            <li key={r.rank}>
                              Top {r.rank}: {r.title}
                            </li>
                          ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">O top 3 vale para a lista semanal. Mova a issue para a semanal para priorizá-la.</p>
                )}
              </div>
              <ResolveIssueForm action={resolveIssueAction.bind(null, org)} issueId={i.id} assignees={i.assignees} today={i.today} slots={RESOLUTION_TASK_SLOTS} />
              <MoveIssueForm action={moveIssueAction.bind(null, org)} issueId={i.id} teamId={i.teamId} horizon={i.horizon} teams={i.moveTeams} />
              <ReasonForm action={dropIssueAction.bind(null, org)} issueId={i.id} title="Descartar" label="Motivo do descarte" submit="Descartar issue" />
            </>
          )}
          {i.can.reopen && <ReasonForm action={reopenIssueAction.bind(null, org)} issueId={i.id} title="Reabrir" label="Motivo da reabertura" submit="Reabrir issue" />}
          {!i.can.resolve && !i.can.reopen && (
            <p className="rounded-2xl border p-5 text-sm">Você pode ver esta issue. Priorizar, resolver e mover ficam com quem gerencia as issues da equipe.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
