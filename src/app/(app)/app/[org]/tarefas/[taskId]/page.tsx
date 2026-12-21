import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TaskStatusBadge } from "@/components/execution/task-status";
import { requireOrgContext } from "@/core/tenant/context";
import { TASK_ORIGIN_LABEL, TASK_PRIORITY_LABEL, executionQueries } from "@/domains/execution";

import { addDependencyAction, cancelTaskAction, changeTaskStatusAction, removeDependencyAction, reopenTaskAction } from "../actions";
import { AddDependencyForm, CancelTaskForm, ReopenTaskForm, RemoveDependencyButton, StatusMoves } from "../_components/task-forms";

export const metadata: Metadata = { title: "Tarefa" };

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

const DONE: Record<string, string> = {
  done: "Tarefa concluída.",
  in_progress: "Tarefa em andamento.",
  blocked: "Tarefa marcada como bloqueada.",
  open: "Tarefa voltou para aberta.",
  canceled: "Tarefa cancelada.",
  reopened: "Tarefa reaberta.",
};

/** Detalhe da tarefa: status, cancelar, reabrir e dependências (RN-EXE-051). Fora do escopo: 404. */
export default async function TarefaPage({ params, searchParams }: PageProps<"/app/[org]/tarefas/[taskId]">) {
  const { org, taskId } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const t = executionQueries.task(authz, taskId);
  if (!t) notFound();
  const removeDep = removeDependencyAction.bind(null, org);

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/tarefas`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar a Minhas tarefas
      </Link>
      {typeof sp.feito === "string" && sp.feito in DONE && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          {DONE[sp.feito]}
        </p>
      )}
      {sp.criada === "1" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Tarefa criada para {t.assignee}.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <TaskStatusBadge status={t.status} />
              {t.overdue && <span className="rounded-full bg-status-off-track/10 px-2.5 py-0.5 text-xs font-semibold text-status-off-track">Vencida</span>}
              <span className="rounded-full border px-2.5 py-0.5 text-xs">Urgência {TASK_PRIORITY_LABEL[t.priority].toLowerCase()}</span>
            </div>
            <h2 className="text-2xl font-bold">{t.title}</h2>
            <p className="text-sm text-muted-foreground">
              {t.assignee} · prazo {day(t.dueOn)}
              {t.teamName ? ` · ${t.teamName}` : ""} · criada por {t.createdBy}
            </p>
          </header>

          <dl className="grid gap-3 rounded-2xl border p-5">
            <div>
              <dt className="text-sm text-muted-foreground">Origem</dt>
              <dd className="font-semibold">
                {TASK_ORIGIN_LABEL[t.originType]}
                {t.issue && (
                  <>
                    {": "}
                    <Link href={`/app/${org}/execucao/issues/${t.issue.id}`} className="underline">
                      {t.issue.title}
                    </Link>
                  </>
                )}
                {t.linkedPriority && !t.issue && (
                  <>
                    {": "}
                    <Link href={`/app/${org}/execucao/prioridades/${t.linkedPriority.id}`} className="underline">
                      {t.linkedPriority.title}
                    </Link>
                  </>
                )}
              </dd>
            </div>
            {t.completedAt && (
              <div>
                <dt className="text-sm text-muted-foreground">Concluída</dt>
                <dd className="font-semibold">
                  {day(t.completedAt)}
                  {t.completedBy ? ` por ${t.completedBy}` : ""}
                </dd>
              </div>
            )}
            {t.canceledReason && (
              <div>
                <dt className="text-sm text-muted-foreground">Motivo do cancelamento</dt>
                <dd>{t.canceledReason}</dd>
              </div>
            )}
          </dl>

          {t.description && <p className="max-w-prose whitespace-pre-line">{t.description}</p>}
          {t.completionCriteria && (
            <section className="rounded-2xl border p-5">
              <h3 className="font-bold">Como saber que terminou</h3>
              <p className="whitespace-pre-line">{t.completionCriteria}</p>
            </section>
          )}

          <section aria-labelledby="dependencias" className="flex flex-col gap-3 rounded-2xl border p-5">
            <h3 id="dependencias" className="text-lg font-bold">
              Dependências
            </h3>
            <p className="text-sm text-muted-foreground">Enquanto uma dependência estiver aberta, esta tarefa não pode ser concluída (RN-EXE-051).</p>
            {t.dependencies.length === 0 ? (
              <p className="text-sm">Não depende de outra tarefa.</p>
            ) : (
              <ul className="divide-y rounded-xl border">
                {t.dependencies.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                    {d.visible ? (
                      <Link href={`/app/${org}/tarefas/${d.id}`} className="font-semibold hover:underline">
                        {d.title}
                      </Link>
                    ) : (
                      <span className="font-semibold">Tarefa fora do seu acesso</span>
                    )}
                    <span className="flex items-center gap-2">
                      <TaskStatusBadge status={d.status} />
                      {t.can.editDependencies && d.visible && <RemoveDependencyButton action={removeDep} taskId={t.id} dependsOn={d.id} title={d.title} />}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {t.can.editDependencies && t.dependencyOptions.length > 0 && (
              <AddDependencyForm action={addDependencyAction.bind(null, org)} taskId={t.id} options={t.dependencyOptions} />
            )}
            {t.dependents.length > 0 && (
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-semibold">Tarefas que esperam esta</h4>
                <ul className="flex flex-col gap-1 text-sm">
                  {t.dependents.map((d) => (
                    <li key={d.id}>
                      <Link href={`/app/${org}/tarefas/${d.id}`} className="underline">
                        {d.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          {t.moves.length > 0 && <StatusMoves action={changeTaskStatusAction.bind(null, org)} taskId={t.id} moves={t.moves} />}
          {t.can.cancel && <CancelTaskForm action={cancelTaskAction.bind(null, org)} taskId={t.id} />}
          {t.can.reopen && <ReopenTaskForm action={reopenTaskAction.bind(null, org)} taskId={t.id} />}
          {t.moves.length === 0 && !t.can.cancel && !t.can.reopen && (
            <p className="rounded-2xl border p-5 text-sm">Você pode ver esta tarefa. Mudar o status fica com o responsável e com quem gerencia as tarefas da equipe.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
