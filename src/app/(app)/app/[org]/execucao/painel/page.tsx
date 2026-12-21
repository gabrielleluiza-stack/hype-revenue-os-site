import type { Metadata } from "next";
import Link from "next/link";
import { GitCommitVertical, PencilLine, Settings2 } from "lucide-react";

import {
  VALUE_STATUS_STYLE,
  ValueStatusLegend,
} from "@/components/metrics/value-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { metricsQueries, VALUE_STATUS_LABEL } from "@/domains/metrics";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel semanal de indicadores" };

/** Tela 3: Painel Semanal de Indicadores (HU-EXE-04 e 05). */
export default async function PainelPage({
  params,
  searchParams,
}: PageProps<"/app/[org]/execucao/painel">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const grid = metricsQueries.grid(authz, {
    scorecardId: typeof sp.painel === "string" ? sp.painel : undefined,
  });
  const base = `/app/${org}/execucao/painel`;

  if (!grid.scorecard) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-8">
        <h2 className="text-xl font-bold">Monte o painel da equipe</h2>
        <p className="max-w-prose text-muted-foreground">
          O painel semanal reúne de 5 a 15 números que dizem se a semana foi
          boa. Escolha as métricas e quem responde por cada linha.
        </p>
        {grid.canCreateScorecard ? (
          <Button asChild>
            <Link href={`${base}/montar`}>Escolher métricas</Link>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Peça a quem faz a gestão da sua equipe para montar o painel.
          </p>
        )}
      </section>
    );
  }

  const sc = grid.scorecard;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">
            Painel Semanal de Indicadores · {sc.name}
          </h2>
          <p className="text-sm text-muted-foreground">
            {sc.teamName ? `Equipe ${sc.teamName}` : "Painel da empresa"} ·{" "}
            {grid.rows.length} linha(s) · últimas {grid.weeks.length} semanas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {grid.canManage && (
            <Button asChild variant="outline">
              <Link href={`${base}/montar?painel=${sc.id}`}>
                <Settings2 aria-hidden />
                Montar painel
              </Link>
            </Button>
          )}
          {grid.canCreateScorecard && (
            <Button asChild variant="outline">
              <Link href={`${base}/montar`}>Novo painel</Link>
            </Button>
          )}
        </div>
      </div>

      {grid.scorecards.length > 1 && (
        <nav
          aria-label="Painéis"
          className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          <ul className="flex w-max gap-2">
            {grid.scorecards.map((s) => (
              <li key={s.id}>
                <Link
                  href={`${base}?painel=${s.id}`}
                  aria-current={s.id === sc.id ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full border px-3 text-sm font-semibold transition",
                    s.id === sc.id
                      ? "border-primary bg-primary/10"
                      : "hover:border-primary/50",
                  )}
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <ValueStatusLegend />

      {grid.rows.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-8">
          <h3 className="text-lg font-bold">
            {grid.hiddenRows
              ? "Nenhuma linha no seu escopo"
              : "Este painel ainda não tem linhas"}
          </h3>
          {grid.canManage && (
            <Button asChild>
              <Link href={`${base}/montar?painel=${sc.id}`}>
                Escolher métricas
              </Link>
            </Button>
          )}
        </section>
      ) : (
        <div
          className="overflow-x-auto rounded-2xl border"
          role="region"
          aria-label={`Grade do ${sc.name}`}
          tabIndex={0}
        >
          <table className="w-full min-w-[1100px] border-collapse text-sm">
            <caption className="sr-only">
              {sc.name}: métricas nas linhas e semanas nas colunas. Cada célula
              mostra valor e status diante da meta; selecione para lançar ou ver
              o histórico.
            </caption>
            <thead>
              <tr className="border-b bg-secondary/50">
                <th
                  scope="col"
                  className="sticky left-0 z-10 min-w-56 bg-secondary px-3 py-2 text-left font-semibold"
                >
                  Métrica
                </th>
                <th scope="col" className="px-2 py-2 text-left font-semibold">
                  Dono
                </th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">
                  Meta
                </th>
                {grid.weeks.map((w) => (
                  <th
                    key={w.id}
                    scope="col"
                    className={cn(
                      "px-1 py-2 text-center text-xs font-semibold",
                      w.current && "bg-accent/40",
                    )}
                  >
                    <abbr title={w.label} className="no-underline">
                      {w.shortLabel}
                    </abbr>
                    {w.current && (
                      <span className="block text-[10px] font-medium text-muted-foreground">
                        em curso
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.rows.map((row) => {
                const lastTarget =
                  [...row.cells].reverse().find((c) => c.targetDisplay)
                    ?.targetDisplay ?? "—";
                return (
                  <tr key={row.itemId} className="border-b last:border-0">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-normal"
                    >
                      <Link
                        href={`/app/${org}/metas/${row.metric.id}`}
                        className="font-semibold hover:underline"
                      >
                        {row.metric.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {row.subject.label}
                        {row.metric.sourceType === "formula" && " · fórmula"}
                        {row.metric.direction === "lower_is_better" &&
                          " · menor é melhor"}
                      </span>
                    </th>
                    <td className="px-2 py-2 text-xs">{row.ownerName}</td>
                    <td className="px-2 py-2 text-right text-xs tabular-nums">
                      {lastTarget}
                    </td>
                    {row.cells.map((c, i) => {
                      const week = grid.weeks[i];
                      const style = c.status
                        ? VALUE_STATUS_STYLE[c.status]
                        : null;
                      const Icon = style?.icon;
                      const label = `${row.metric.name}, ${row.subject.label}, ${week.label}: ${c.value === null ? "sem valor" : c.display}${c.targetDisplay ? `, meta ${c.targetDisplay}` : ", sem meta"}${c.status ? `, ${VALUE_STATUS_LABEL[c.status]}` : ""}${c.corrected ? ", corrigido" : ""}${c.versionBreak ? ", nova versão da métrica" : ""}${c.canEnter ? ". Lançar ou corrigir" : ". Ver histórico"}`;
                      return (
                        <td
                          key={c.periodId}
                          className={cn(
                            "p-0.5",
                            week.current && "bg-accent/20",
                          )}
                        >
                          <Link
                            href={`${base}/lancar?linha=${row.itemId}&semana=${c.periodId}`}
                            aria-label={label}
                            title={label}
                            className={cn(
                              "relative flex h-11 min-w-16 flex-col items-center justify-center rounded-md px-1 tabular-nums transition hover:ring-2 hover:ring-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                              style?.cell ?? "text-foreground",
                              c.versionBreak &&
                                "border-l-4 border-dashed border-foreground/60",
                            )}
                          >
                            <span className="flex items-center gap-1 text-xs font-semibold">
                              {Icon && (
                                <Icon
                                  className="size-3.5 shrink-0"
                                  aria-hidden
                                />
                              )}
                              {c.value === null ? (
                                c.canEnter ? (
                                  <PencilLine
                                    className="size-3.5 opacity-50"
                                    aria-hidden
                                  />
                                ) : (
                                  "—"
                                )
                              ) : (
                                c.display
                              )}
                            </span>
                            {c.corrected && (
                              <span className="text-[10px] leading-none opacity-80">
                                corrigido
                              </span>
                            )}
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        <p className="inline-flex items-center gap-1">
          <GitCommitVertical className="size-3.5" aria-hidden />
          Borda tracejada à esquerda: a definição da métrica mudou a partir
          dessa semana (nova versão); a série anterior não é comparável.
        </p>
        {grid.hiddenRows > 0 && (
          <p>
            {grid.hiddenRows} linha(s) deste painel estão fora do seu escopo de
            leitura.
          </p>
        )}
        <p>
          Lançamentos valem para a semana em curso e as 4 anteriores. Correções
          guardam o valor anterior e pedem motivo.
        </p>
      </div>
    </div>
  );
}
