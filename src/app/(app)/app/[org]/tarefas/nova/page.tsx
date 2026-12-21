import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { createTaskAction } from "../actions";
import { CreateTaskForm } from "../_components/task-forms";

export const metadata: Metadata = { title: "Nova tarefa" };

export default async function NovaTarefaPage({ params, searchParams }: PageProps<"/app/[org]/tarefas/nova">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const opts = executionQueries.taskFormOptions(authz, {
    issueId: typeof sp.issue === "string" ? sp.issue : undefined,
    priorityId: typeof sp.prioridade === "string" ? sp.prioridade : undefined,
  });
  if (!opts.canCreate) notFound();
  const back = opts.issue ? `/app/${org}/execucao/issues/${opts.issue.id}` : opts.priority ? `/app/${org}/execucao/prioridades/${opts.priority.id}` : `/app/${org}/tarefas`;
  const defaultTeam = opts.issue?.teamId ?? opts.priority?.teamId ?? "";
  return (
    <div className="flex flex-col gap-6">
      <Link href={back} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar
      </Link>
      <h2 className="text-xl font-bold">Nova tarefa</h2>
      <CreateTaskForm
        action={createTaskAction.bind(null, org)}
        assignees={opts.assignees}
        defaultAssignee={opts.assignees.some((a) => a.value === authz.userId) ? authz.userId : ""}
        teams={opts.teams}
        defaultTeam={opts.teams.some((t) => t.value === defaultTeam) ? defaultTeam : ""}
        today={opts.today}
        issue={opts.issue}
        priority={opts.priority}
      />
    </div>
  );
}
