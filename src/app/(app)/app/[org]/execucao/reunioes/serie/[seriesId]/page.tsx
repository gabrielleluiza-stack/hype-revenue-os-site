import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

import { saveSeriesAction } from "../../actions";
import { SeriesForm } from "../../_components/series-form";

export const metadata: Metadata = { title: "Editar série de reuniões" };

/** HU-EXE-09: editar a série. Reuniões já iniciadas guardam a própria pauta. Fora do escopo: 404. */
export default async function EditarSeriePage({ params }: PageProps<"/app/[org]/execucao/reunioes/serie/[seriesId]">) {
  const { org, seriesId } = await params;
  const { authz } = await requireOrgContext(org);
  const form = executionQueries.seriesForm(authz, { seriesId });
  if (!form?.series) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/execucao/reunioes?equipe=${form.series.teamId}`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar às reuniões
      </Link>
      <h2 className="text-xl font-bold">Editar {form.series.name}</h2>
      <p className="max-w-prose text-muted-foreground">A reunião agendada acompanha a mudança; as que já aconteceram guardam a pauta que tiveram.</p>
      <SeriesForm action={saveSeriesAction.bind(null, org)} {...form} />
    </div>
  );
}
