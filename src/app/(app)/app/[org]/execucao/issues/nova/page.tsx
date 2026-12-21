import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { createIssueAction } from "../actions";
import { CreateIssueForm } from "../_components/issue-forms";

export const metadata: Metadata = { title: "Registrar issue" };

export default async function NovaIssuePage({ params, searchParams }: PageProps<"/app/[org]/execucao/issues/nova">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const opts = executionQueries.issueFormOptions(authz, {
    teamId: typeof sp.equipe === "string" ? sp.equipe : undefined,
    priorityId: typeof sp.prioridade === "string" ? sp.prioridade : undefined,
  });
  if (!opts.canCreate) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/execucao/issues`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar às issues
      </Link>
      <h2 className="text-xl font-bold">Registrar issue</h2>
      <CreateIssueForm action={createIssueAction.bind(null, org)} teams={opts.teams} defaultTeam={opts.defaultTeam} owners={opts.owners} priority={opts.priority} />
    </div>
  );
}
