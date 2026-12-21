import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";

import { ValueStatusBadge } from "@/components/metrics/value-status";
import { requireOrgContext } from "@/core/tenant/context";
import { metricsQueries, UNIT_LABEL } from "@/domains/metrics";

import { enterValueAction } from "../actions";
import { EnterValueForm } from "../_components/forms";

export const metadata: Metadata = { title: "Lançar indicador" };

const when = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });

/** HU-EXE-05: lançar, corrigir e ver o histórico de uma célula do painel. Fora do escopo: 404. */
export default async function LancarPage({
  params,
  searchParams,
}: PageProps<"/app/[org]/execucao/painel/lancar">) {
  const { org } = await params;
  const sp = await searchParams;
  const linha = typeof sp.linha === "string" ? sp.linha : "";
  const semana = typeof sp.semana === "string" ? sp.semana : "";
  const { authz } = await requireOrgContext(org);
  const cell = metricsQueries.cell(authz, linha, semana);
  if (!cell) notFound();
  const back = `/app/${org}/execucao/painel?painel=${cell.scorecard.id}`;
  const unitHint =
    cell.metric.unit === "percent"
      ? "Em pontos percentuais: 37,5 para 37,5%."
      : cell.metric.unit === "currency"
        ? `Em ${cell.metric.currency ?? "BRL"}, como 125000 ou 125.000,50.`
        : `${UNIT_LABEL[cell.metric.unit]}.`;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={back}
        className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao {cell.scorecard.name}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 className="text-xl font-bold">{cell.metric.name}</h2>
            <p className="text-sm text-muted-foreground">
              {cell.subject.label} · {cell.period.label} · dono da linha:{" "}
              {cell.ownerName}
            </p>
          </header>

          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border p-4">
              <dt className="text-xs font-semibold text-muted-foreground">
                Valor vigente
              </dt>
              <dd className="text-2xl font-bold tabular-nums">
                {cell.current?.display ?? "Sem valor"}
              </dd>
            </div>
            <div className="rounded-2xl border p-4">
              <dt className="text-xs font-semibold text-muted-foreground">
                Meta da semana
              </dt>
              <dd className="text-2xl font-bold tabular-nums">
                {cell.target?.display ?? "Sem meta"}
              </dd>
              {cell.target && (
                <dd className="text-xs text-muted-foreground">
                  Faixa de atenção: {cell.target.tolerance}%
                </dd>
              )}
            </div>
            <div className="rounded-2xl border p-4">
              <dt className="text-xs font-semibold text-muted-foreground">
                Status
              </dt>
              <dd className="mt-1">
                <ValueStatusBadge status={cell.status} />
              </dd>
            </div>
          </dl>

          <section aria-labelledby="historico" className="flex flex-col gap-3">
            <h3
              id="historico"
              className="inline-flex items-center gap-2 text-lg font-bold"
            >
              <History className="size-5" aria-hidden />
              Histórico da célula
            </h3>
            {cell.history.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum valor lançado nesta semana.
              </p>
            ) : (
              <ol className="flex flex-col divide-y rounded-2xl border">
                {cell.history.map((h) => (
                  <li key={h.id} className="flex flex-col gap-1 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold tabular-nums">
                        {h.display}
                      </span>
                      <span
                        className={
                          h.isCurrent
                            ? "rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold"
                            : "rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
                        }
                      >
                        {h.isCurrent ? "Vigente" : "Substituído"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        versão {h.definitionVersion} da métrica
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {h.source === "formula"
                        ? "Calculado pela fórmula"
                        : `Lançado por ${h.enteredBy}`}{" "}
                      em {when(h.createdAt, cell.timezone)}
                    </p>
                    {h.correctionReason && (
                      <p className="text-sm">
                        Motivo da correção: {h.correctionReason}
                      </p>
                    )}
                    {h.note && <p className="text-sm">Observação: {h.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          {cell.metric.sourceType === "formula" ? (
            <p className="rounded-2xl border p-5 text-sm">
              Esta métrica é calculada ({cell.metric.formulaText}). O valor muda
              sozinho quando um operando é lançado ou corrigido.
            </p>
          ) : cell.period.future ? (
            <p className="rounded-2xl border p-5 text-sm">
              Esta semana ainda não começou.
            </p>
          ) : cell.canEnter ? (
            <EnterValueForm
              action={enterValueAction.bind(null, org)}
              itemId={cell.itemId}
              periodId={cell.period.id}
              correcting={cell.current !== null}
              backfill={cell.backfill}
              unitHint={unitHint}
            />
          ) : (
            <p className="rounded-2xl border p-5 text-sm">
              Você pode ver esta célula, mas não lançar nela: o lançamento vale
              para os seus números (ou os da sua unidade, conforme o seu papel)
              e para a semana em curso e as 4 anteriores.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
