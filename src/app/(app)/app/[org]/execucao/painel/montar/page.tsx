import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { authorize, can } from "@/core/authorization";
import { requireOrgContext } from "@/core/tenant/context";
import { metricsQueries } from "@/domains/metrics";

import {
  addScorecardItemAction,
  createScorecardAction,
  removeScorecardItemAction,
} from "../actions";
import {
  AddItemForm,
  CreateScorecardForm,
  RemoveItemButton,
} from "../_components/forms";

export const metadata: Metadata = { title: "Montar painel" };

/** HU-EXE-04: montar o painel semanal (linhas, sujeitos e donos) e criar painéis novos. */
export default async function MontarPage({
  params,
  searchParams,
}: PageProps<"/app/[org]/execucao/painel/montar">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const base = `/app/${org}/execucao/painel`;
  const scorecardId = typeof sp.painel === "string" ? sp.painel : null;

  if (!scorecardId) {
    if (!can(authz, "metrics.scorecard.manage")) notFound();
    const grid = metricsQueries.grid(authz);
    const teams = metricsQueries
      .teams(authz)
      .filter((t) =>
        authorize(authz, "metrics.scorecard.manage", { teamId: t.value }),
      );
    const canCompany = authorize(authz, "metrics.scorecard.manage", {});
    return (
      <div className="flex flex-col gap-6">
        <Link
          href={base}
          className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar ao painel
        </Link>
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">Novo painel semanal</h2>
          <p className="max-w-prose text-sm text-muted-foreground">
            Crie o painel e, em seguida, escolha as métricas e o dono de cada
            linha. Cada painel aceita até {grid.maxItems} linhas.
          </p>
        </div>
        <div className="max-w-xl">
          <CreateScorecardForm
            action={createScorecardAction.bind(null, org)}
            teams={teams}
            canCompany={canCompany}
          />
        </div>
      </div>
    );
  }

  const editor = metricsQueries.scorecardEditor(authz, scorecardId);
  if (!editor || !editor.canManage) notFound();
  const sc = editor.scorecard;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`${base}?painel=${sc.id}`}
        className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao {sc.name}
      </Link>
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">Montar {sc.name}</h2>
        <p className="text-sm text-muted-foreground">
          {sc.teamName ? `Equipe ${sc.teamName}` : "Painel da empresa"} ·{" "}
          {editor.items.length} de {editor.maxItems} linhas
        </p>
        {sp.criado === "1" && (
          <p
            role="status"
            className="mt-2 rounded-xl bg-secondary px-4 py-3 text-sm font-medium"
          >
            Painel criado. Agora adicione as linhas.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <section aria-labelledby="linhas" className="flex flex-col gap-3">
          <h3 id="linhas" className="text-lg font-bold">
            Linhas do painel
          </h3>
          {editor.items.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed p-6 text-sm text-muted-foreground">
              Nenhuma linha ainda. Escolha a primeira métrica ao lado.
            </p>
          ) : (
            <ol className="divide-y rounded-2xl border">
              {editor.items.map((i) => (
                <li
                  key={i.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="font-semibold">
                      {i.position}. {i.metricName}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {i.subject.label} · dono: {i.ownerName}
                    </span>
                  </div>
                  <RemoveItemButton
                    action={removeScorecardItemAction.bind(null, org)}
                    itemId={i.id}
                    label={`${i.metricName} de ${i.subject.label}`}
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
        <aside>
          {editor.full ? (
            <p className="rounded-2xl border p-5 text-sm">
              O painel chegou ao limite de {editor.maxItems} linhas. Retire uma
              para adicionar outra.
            </p>
          ) : (
            <AddItemForm
              action={addScorecardItemAction.bind(null, org)}
              scorecardId={sc.id}
              metrics={editor.metrics.map((m) => ({
                value: m.id,
                label: m.name,
              }))}
              subjects={editor.subjects}
              owners={editor.owners}
              defaultSubject={sc.teamId ? `team:${sc.teamId}` : "company"}
            />
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            Falta uma métrica?{" "}
            <Link
              href={`/app/${org}/metas/nova`}
              className="font-semibold underline"
            >
              Cadastre no catálogo
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
