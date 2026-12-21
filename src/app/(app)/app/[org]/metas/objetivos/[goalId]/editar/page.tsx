import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

import { saveGoalAction } from "../../actions";
import { GoalForm } from "../../_components/goal-forms";

export const metadata: Metadata = { title: "Editar objetivo" };

/** HU-EXE-13: editar um objetivo aberto. Fora do escopo de alteração ou fechado: 404. */
export default async function EditarObjetivoPage({ params }: PageProps<"/app/[org]/metas/objetivos/[goalId]/editar">) {
  const { org, goalId } = await params;
  const { authz } = await requireOrgContext(org);
  const opts = executionQueries.goalFormOptions(authz, { goalId });
  if (!opts) notFound();
  const metrics = metricsQueries.metricChoices(authz).map((m) => ({ value: m.id, label: m.name }));
  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/metas/objetivos/${goalId}`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao objetivo
      </Link>
      <h2 className="text-xl font-bold">Editar objetivo</h2>
      <GoalForm action={saveGoalAction.bind(null, org)} values={opts.values} units={opts.units} owners={opts.owners} parents={opts.parents} metrics={metrics} isNew={false} />
    </div>
  );
}
