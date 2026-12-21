import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { MAX_PLAN_DIFFERENTIATORS, MAX_PLAN_ITEMS, MAX_PLAN_VALUES, PLAN_SECTIONS, executionQueries } from "@/domains/execution";

import { publishPlanAction, savePlanDraftAction } from "../actions";
import { PlanDraftForm, PublishPlanForm } from "../_components/plan-forms";

export const metadata: Metadata = { title: "Rascunho do Plano Estratégico" };

/** Tela 9, editor do rascunho (HU-EXE-14). RN-EXE-061: sem execution.plan.manage, 404. */
export default async function RascunhoPage({ params }: PageProps<"/app/[org]/execucao/plano/rascunho">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const editor = executionQueries.planEditor(authz);
  if (!editor) notFound();
  const { annual_goal_ids, ...values } = editor.values;
  const base = `/app/${org}/execucao/plano`;
  const next = (editor.currentVersion ?? 0) + 1;

  return (
    <div className="flex flex-col gap-6">
      <Link href={base} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao Plano Estratégico
      </Link>
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">Rascunho do Plano Estratégico</h2>
        <p className="text-sm text-muted-foreground">
          Só quem gerencia o plano vê o rascunho. {editor.currentVersion ? `A versão publicada é a ${editor.currentVersion}.` : "Ainda não há versão publicada."}{" "}
          {editor.currentVersion && editor.changed ? "O rascunho tem mudanças não publicadas." : ""}
        </p>
        {editor.currentVersion && editor.changed && (
          <Link href={`${base}/comparar?de=${editor.currentVersion}&para=rascunho`} className="w-fit text-sm font-semibold hover:underline">
            Comparar o rascunho com a versão {editor.currentVersion}
          </Link>
        )}
      </div>
      {editor.empty && (
        <p className="max-w-3xl rounded-xl bg-secondary px-4 py-3 text-sm">
          Plano em branco. Cada seção traz um exemplo escrito pela Hype para orientar o preenchimento. Comece pelo propósito e pelos valores; as outras seções podem vir depois.
        </p>
      )}
      <PlanDraftForm
        action={savePlanDraftAction.bind(null, org)}
        sections={PLAN_SECTIONS.map((s) => ({ key: s.key, label: s.label, example: s.example }))}
        values={values}
        goalIds={annual_goal_ids}
        goals={editor.goals}
        limits={{ values: MAX_PLAN_VALUES, items: MAX_PLAN_ITEMS, differentiators: MAX_PLAN_DIFFERENTIATORS }}
      />
      <PublishPlanForm action={publishPlanAction.bind(null, org)} nextVersion={next} />
    </div>
  );
}
