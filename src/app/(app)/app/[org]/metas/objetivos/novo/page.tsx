import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

import { saveGoalAction } from "../actions";
import { GoalForm } from "../_components/goal-forms";

export const metadata: Metadata = { title: "Novo objetivo" };

/** HU-EXE-13: novo objetivo (de topo ou desdobrado de um pai). Sem execution.goal.manage: 404. */
export default async function NovoObjetivoPage({ params, searchParams }: PageProps<"/app/[org]/metas/objetivos/novo">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const opts = executionQueries.goalFormOptions(authz, { parentId: typeof sp.pai === "string" ? sp.pai : undefined });
  if (!opts) notFound();
  const metrics = metricsQueries.metricChoices(authz).map((m) => ({ value: m.id, label: m.name }));
  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/metas/objetivos`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar aos objetivos
      </Link>
      <h2 className="text-xl font-bold">Novo objetivo</h2>
      <GoalForm action={saveGoalAction.bind(null, org)} values={opts.values} units={opts.units} owners={opts.owners} parents={opts.parents} metrics={metrics} isNew />
    </div>
  );
}
