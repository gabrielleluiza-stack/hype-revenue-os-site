import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { saveSeriesAction } from "../../actions";
import { SeriesForm } from "../../_components/series-form";

export const metadata: Metadata = { title: "Nova série de reuniões" };

/** HU-EXE-09: série nova, começando pelo modelo da Hype. */
export default async function NovaSeriePage({ params, searchParams }: PageProps<"/app/[org]/execucao/reunioes/serie/nova">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const form = executionQueries.seriesForm(authz, { teamId: typeof sp.equipe === "string" ? sp.equipe : undefined });
  if (!form) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/execucao/reunioes?equipe=${form.defaultTeam}`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar às reuniões
      </Link>
      <h2 className="text-xl font-bold">Nova série de reuniões</h2>
      <p className="max-w-prose text-muted-foreground">O modelo da Hype já vem preenchido. Ajuste os blocos e os tempos ao jeito da sua equipe.</p>
      <SeriesForm action={saveSeriesAction.bind(null, org)} {...form} />
    </div>
  );
}
