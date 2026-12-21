import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { createPriorityAction } from "../../actions";
import { PriorityForm } from "../../_components/priority-form";

export const metadata: Metadata = { title: "Nova prioridade" };

export default async function NovaPrioridadePage({ params, searchParams }: PageProps<"/app/[org]/execucao/prioridades/nova">) {
  const { org } = await params;
  const { ciclo } = await searchParams;
  const { authz } = await requireOrgContext(org);
  const options = executionQueries.priorityFormOptions(authz);
  // Sem execution.priority.create, a tela não existe para este papel (404).
  if (!options || options.cycles.length === 0) notFound();
  const defaultCycle = options.cycles.find((c) => c.id === ciclo) ?? options.cycles.find((c) => c.status === "active") ?? options.cycles[0];

  return (
    <section aria-labelledby="titulo-nova" className="flex flex-col gap-4">
      <Link href={`/app/${org}/execucao`} className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft className="size-4" aria-hidden />
        Prioridades do ciclo
      </Link>
      <h2 id="titulo-nova" className="text-xl font-bold">
        Nova prioridade trimestral
      </h2>
      <PriorityForm action={createPriorityAction.bind(null, org)} options={options} defaultCycleId={defaultCycle.id} />
    </section>
  );
}
