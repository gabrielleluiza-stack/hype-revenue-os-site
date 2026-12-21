import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { VALUE_STATUS_STYLE } from "@/components/metrics/value-status";
import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import {
  DIRECTION_LABEL,
  ROLLUP_LABEL,
  SOURCE_LABEL,
  UNIT_LABEL,
  VALUE_STATUS_LABEL,
  metricsQueries,
} from "@/domains/metrics";
import { cn } from "@/lib/utils";

import { setTargetAction } from "../actions";
import { TargetForm } from "../_components/metric-forms";

export const metadata: Metadata = { title: "Métrica" };

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

/** Detalhe da métrica: definição, versões (RN-EXE-016), metas por período e valores recentes por sujeito. */
export default async function MetricaPage({
  params,
  searchParams,
}: PageProps<"/app/[org]/metas/[metricId]">) {
  const { org, metricId } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const d = metricsQueries.metric(authz, metricId);
  if (!d) notFound();
  const m = d.metric;
  const notice =
    sp.criada === "1"
      ? "Métrica criada. Defina as metas e coloque-a num painel semanal."
      : typeof sp.versao === "string"
        ? `Métrica salva na versão ${sp.versao}. Os valores anteriores continuam na versão em que foram lançados.`
        : sp.salva === "1"
          ? "Métrica salva. Nada que mude a série foi alterado, então a versão continua a mesma."
          : null;
  const currentWeek =
    d.upcomingWeeks.find((w) => w.current)?.value ??
    d.upcomingWeeks[0]?.value ??
    "";

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/app/${org}/metas`}
        className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao catálogo
      </Link>
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium"
        >
          {notice}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold">{m.name}</h2>
          {m.description && (
            <p className="max-w-prose text-muted-foreground">{m.description}</p>
          )}
        </div>
        {d.canEdit && !m.archived && (
          <Button asChild variant="outline">
            <Link href={`/app/${org}/metas/${m.id}/editar`}>
              <Pencil aria-hidden />
              Editar
            </Link>
          </Button>
        )}
      </div>

      <dl className="grid gap-3 rounded-2xl border p-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [
            "Unidade",
            `${UNIT_LABEL[m.unit]}${m.currency ? ` (${m.currency})` : ""}`,
          ],
          ["Direção", DIRECTION_LABEL[m.direction]],
          ["Agregação", ROLLUP_LABEL[m.rollup]],
          ["Fonte", SOURCE_LABEL[m.sourceType]],
          ["Fórmula", m.formulaText ?? "—"],
          ["Responsável", m.unitName ?? "Empresa"],
          ["Versão atual", String(m.version)],
          ["Chave", m.key],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
            <dd className="text-sm">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section aria-labelledby="valores" className="flex flex-col gap-4">
          <h3 id="valores" className="text-lg font-bold">
            Metas e valores das últimas semanas
          </h3>
          {d.subjects.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed p-6 text-sm text-muted-foreground">
              Ainda não há metas nem valores no seu escopo.
            </p>
          ) : (
            d.subjects.map((s) => (
              <div
                key={`${s.subject.kind}-${s.subject.label}`}
                className="overflow-x-auto rounded-2xl border"
                role="region"
                aria-label={`Semanas de ${s.subject.label}`}
                tabIndex={0}
              >
                <table className="w-full min-w-[560px] text-sm">
                  <caption className="px-4 pt-3 text-left font-semibold">
                    {s.subject.label}
                  </caption>
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th
                        scope="col"
                        className="px-4 py-2 text-left font-semibold"
                      >
                        Semana
                      </th>
                      <th
                        scope="col"
                        className="px-2 py-2 text-right font-semibold"
                      >
                        Meta
                      </th>
                      <th
                        scope="col"
                        className="px-2 py-2 text-right font-semibold"
                      >
                        Valor
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2 text-left font-semibold"
                      >
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...s.weeks].reverse().map((w, i, arr) => {
                      const st = w.status ? VALUE_STATUS_STYLE[w.status] : null;
                      const older = arr[i + 1];
                      const versionBreak =
                        w.version !== null &&
                        older?.version != null &&
                        older.version !== w.version;
                      return (
                        <tr
                          key={w.periodId}
                          className={cn(
                            "border-b last:border-0",
                            versionBreak &&
                              "border-b-2 border-dashed border-b-foreground/60",
                          )}
                        >
                          <td className="px-4 py-1.5">
                            {w.label}
                            {versionBreak && (
                              <span className="block text-xs text-muted-foreground">
                                Versão {w.version} a partir desta semana
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {w.target ?? "—"}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {w.value}
                          </td>
                          <td className={cn("px-4 py-1.5", st?.text)}>
                            {st ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                                <st.icon className="size-3.5" aria-hidden />
                                {VALUE_STATUS_LABEL[w.status!]}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {w.target ? "Em curso" : "Sem meta"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </section>

        <aside className="flex flex-col gap-5">
          {d.canSetTargets && d.targetSubjects.length > 0 && (
            <TargetForm
              action={setTargetAction.bind(null, org)}
              metricId={m.id}
              subjects={d.targetSubjects}
              weeks={d.upcomingWeeks}
              defaultFrom={currentWeek}
            />
          )}
          <section
            aria-labelledby="versoes"
            className="flex flex-col gap-2 rounded-2xl border p-5"
          >
            <h3 id="versoes" className="text-lg font-bold">
              Versões
            </h3>
            <ol className="flex flex-col gap-2 text-sm">
              {d.versions.map((v) => (
                <li key={v.version}>
                  <span className="font-semibold">Versão {v.version}</span> ·{" "}
                  {day(v.createdAt)} · {v.createdBy}
                  <span className="block text-xs text-muted-foreground">
                    {UNIT_LABEL[v.snapshot.unit as keyof typeof UNIT_LABEL] ??
                      String(v.snapshot.unit)}
                    ,{" "}
                    {ROLLUP_LABEL[
                      v.snapshot.rollup as keyof typeof ROLLUP_LABEL
                    ]?.toLowerCase() ?? String(v.snapshot.rollup)}
                    ,{" "}
                    {DIRECTION_LABEL[
                      v.snapshot.direction as keyof typeof DIRECTION_LABEL
                    ]?.toLowerCase() ?? String(v.snapshot.direction)}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          {(d.scorecards.length > 0 || d.usedIn.length > 0) && (
            <section className="flex flex-col gap-2 rounded-2xl border p-5 text-sm">
              <h3 className="text-lg font-bold">Onde aparece</h3>
              {d.scorecards.length > 0 && (
                <p>Painéis: {d.scorecards.join(", ")}.</p>
              )}
              {d.usedIn.length > 0 && (
                <p>
                  Usada nas fórmulas:{" "}
                  {d.usedIn.map((u, i) => (
                    <span key={u.id}>
                      {i > 0 && ", "}
                      <Link
                        href={`/app/${org}/metas/${u.id}`}
                        className="font-semibold underline"
                      >
                        {u.name}
                      </Link>
                    </span>
                  ))}
                  .
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
