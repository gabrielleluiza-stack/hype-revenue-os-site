import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FunctionSquare, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import {
  DIRECTION_LABEL,
  SOURCE_LABEL,
  UNIT_LABEL,
  metricsQueries,
} from "@/domains/metrics";

export const metadata: Metadata = { title: "Metas" };

/** Tela 4: catálogo de métricas (HU-EXE-03). Objetivos (tela 8) chegam numa etapa seguinte. */
export default async function MetasPage({
  params,
}: PageProps<"/app/[org]/metas">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const catalog = metricsQueries.catalog(authz);
  const base = `/app/${org}/metas`;

  if (!catalog) {
    return (
      <section className="rounded-2xl border p-8">
        <h2 className="text-xl font-bold">Seu papel não inclui métricas</h2>
        <p className="text-muted-foreground">
          Peça a quem administra a organização se precisar ver o catálogo.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">Catálogo de métricas</h2>
          <p className="text-sm text-muted-foreground">
            {catalog.metrics.length} métrica(s). Cada número tem uma definição
            só, usada no painel semanal, nas metas e, depois, nos objetivos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/app/${org}/execucao/painel`}>
              Abrir painel semanal
            </Link>
          </Button>
          {catalog.canCreate && (
            <Button asChild>
              <Link href={`${base}/nova`}>
                <Plus aria-hidden />
                Nova métrica
              </Link>
            </Button>
          )}
        </div>
      </div>

      {catalog.metrics.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-8">
          <h3 className="text-lg font-bold">Nenhuma métrica cadastrada</h3>
          <p className="max-w-prose text-muted-foreground">
            Comece pelos números que dizem se a semana foi boa: leads aceitos,
            reuniões agendadas, propostas enviadas, negócios ganhos, receita
            recorrente e chamados abertos. Os modelos sugeridos pela Hype para
            empresas de software entram aqui quando a lista for definida.
          </p>
          {catalog.canCreate && (
            <Button asChild>
              <Link href={`${base}/nova`}>Criar a primeira métrica</Link>
            </Button>
          )}
        </section>
      ) : (
        <ul className="divide-y rounded-2xl border">
          {catalog.metrics.map((m) => (
            <li key={m.id}>
              <Link
                href={`${base}/${m.id}`}
                className="flex flex-col gap-2 p-4 transition hover:bg-secondary md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] md:items-center md:gap-4"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    {m.sourceType === "formula" && (
                      <FunctionSquare
                        className="size-4 shrink-0"
                        aria-label="Fórmula"
                      />
                    )}
                    {m.name}
                    {m.archived && (
                      <span className="rounded-full border px-2 text-xs font-medium text-muted-foreground">
                        Arquivada
                      </span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {m.formulaText ?? m.description}
                  </span>
                </span>
                <span className="text-sm">
                  {UNIT_LABEL[m.unit]} ·{" "}
                  {DIRECTION_LABEL[m.direction].toLowerCase()}
                </span>
                <span className="text-sm text-muted-foreground">
                  {SOURCE_LABEL[m.sourceType]} · {m.unitName ?? "Empresa"} ·
                  versão {m.version}
                  {m.scorecards > 0 ? ` · em ${m.scorecards} painel(is)` : ""}
                </span>
                <ChevronRight
                  className="hidden size-4 text-muted-foreground md:block"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
