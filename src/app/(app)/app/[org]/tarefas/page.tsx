import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheckBig, Link2, Plus } from "lucide-react";

import { TaskStatusBadge } from "@/components/execution/task-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { TASK_ORIGIN_LABEL, TASK_PRIORITY_LABEL, executionQueries, type TaskOrigin } from "@/domains/execution";
import { cn } from "@/lib/utils";

import { completeTaskAction } from "./actions";
import { CompleteButton } from "./_components/task-forms";

export const metadata: Metadata = { title: "Minhas tarefas" };

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

const BUCKETS = [
  { key: "overdue", label: "Vencidas" },
  { key: "today", label: "Hoje" },
  { key: "week", label: "Esta semana" },
  { key: "later", label: "Depois" },
] as const;

const ORIGINS = Object.keys(TASK_ORIGIN_LABEL) as TaskOrigin[];

/** Tela 7, Minhas tarefas (HU-EXE-12): todas as origens numa lista, por prazo, com conclusão em um clique. */
export default async function TarefasPage({ params, searchParams }: PageProps<"/app/[org]/tarefas">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const origin = typeof sp.origem === "string" && ORIGINS.includes(sp.origem as TaskOrigin) ? (sp.origem as TaskOrigin) : undefined;
  const data = executionQueries.myTasks(authz, { origin });
  const complete = completeTaskAction.bind(null, org);
  const base = `/app/${org}/tarefas`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtrar por origem" className="flex flex-wrap gap-2">
          {[{ value: undefined, label: "Todas" }, ...data.origins.map((o) => ({ value: o, label: TASK_ORIGIN_LABEL[o] }))].map((o) => (
            <Link
              key={o.label}
              href={o.value ? `${base}?origem=${o.value}` : base}
              aria-current={origin === o.value ? "page" : undefined}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-sm font-semibold",
                origin === o.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary",
              )}
            >
              {o.label}
            </Link>
          ))}
        </nav>
        {data.canCreate && (
          <Button asChild>
            <Link href={`${base}/nova`}>
              <Plus aria-hidden />
              Nova tarefa
            </Link>
          </Button>
        )}
      </div>

      {data.total === 0 ? (
        <section className="flex flex-col items-start gap-2 rounded-2xl border-2 border-dashed p-6">
          <CircleCheckBig className="size-6" aria-hidden />
          <h2 className="text-xl font-bold">Tudo em dia</h2>
          <p className="text-muted-foreground">{origin ? `Nenhuma tarefa aberta com origem “${TASK_ORIGIN_LABEL[origin]}”.` : "Você não tem tarefas abertas."}</p>
        </section>
      ) : (
        BUCKETS.map((b) => {
          const items = data.buckets[b.key];
          if (items.length === 0) return null;
          return (
            <section key={b.key} aria-labelledby={`b-${b.key}`} className="flex flex-col gap-3">
              <h2 id={`b-${b.key}`} className={cn("text-lg font-bold", b.key === "overdue" && "text-status-off-track")}>
                {b.label} <span className="font-normal text-muted-foreground">({items.length})</span>
              </h2>
              <ul className="divide-y rounded-2xl border">
                {items.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link href={`${base}/${t.id}`} className="font-semibold hover:underline">
                        {t.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {t.overdue ? <strong className="text-status-off-track">Venceu {day(t.dueOn)}</strong> : `Prazo ${day(t.dueOn)}`}
                        {" · "}
                        {TASK_ORIGIN_LABEL[t.originType]}
                        {t.originTitle ? `: ${t.originTitle}` : ""}
                        {t.priority !== "normal" ? ` · ${TASK_PRIORITY_LABEL[t.priority]}` : ""}
                      </p>
                      {t.blockedBy.length > 0 && (
                        <p className="flex items-center gap-1 text-sm text-status-at-risk">
                          <Link2 className="size-4 shrink-0" aria-hidden />
                          Depende de: {t.blockedBy.map((x) => x.title).join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-start gap-3">
                      <TaskStatusBadge status={t.status} className="mt-2" />
                      {t.status !== "blocked" && <CompleteButton action={complete} taskId={t.id} title={t.title} />}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      {data.done.length > 0 && (
        <section aria-labelledby="concluidas" className="flex flex-col gap-3">
          <h2 id="concluidas" className="text-lg font-bold">
            Concluídas nos últimos 7 dias
          </h2>
          <ul className="divide-y rounded-2xl border">
            {data.done.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <Link href={`${base}/${t.id}`} className="text-muted-foreground line-through hover:underline">
                  {t.title}
                </Link>
                <TaskStatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
