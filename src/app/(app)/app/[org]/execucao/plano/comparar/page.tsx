import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Minus, Plus } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

export const metadata: Metadata = { title: "Comparar versões do Plano Estratégico" };

/** Tela 9, comparação de versões por seção. O rascunho só entra para quem gerencia o plano (RN-EXE-061). */
export default async function CompararPage({ params, searchParams }: PageProps<"/app/[org]/execucao/plano/comparar">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const from = typeof sp.de === "string" && /^\d+$/.test(sp.de) ? Number(sp.de) : NaN;
  const to = sp.para === "rascunho" ? "draft" : typeof sp.para === "string" && /^\d+$/.test(sp.para) ? Number(sp.para) : NaN;
  const cmp = Number.isNaN(from) || (to !== "draft" && Number.isNaN(to)) ? null : executionQueries.planCompare(authz, from, to);
  if (!cmp) notFound();
  const changed = cmp.sections.filter((s) => s.changed);

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/app/${org}/execucao/plano`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao Plano Estratégico
      </Link>
      <h2 className="text-xl font-bold">
        {cmp.fromLabel} → {cmp.toLabel}
      </h2>
      {changed.length === 0 ? (
        <p className="rounded-2xl border p-6 text-sm">Nenhuma seção mudou entre as duas.</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {changed.length} seção(ões) mudaram: {changed.map((s) => s.label).join(", ")}.
        </p>
      )}
      <div className="flex flex-col gap-4">
        {changed.map((s) => (
          <section key={s.key} aria-labelledby={`cmp-${s.key}`} className="flex flex-col gap-2 rounded-2xl border p-5">
            <h3 id={`cmp-${s.key}`} className="font-bold">
              {s.label}
            </h3>
            <ul className="flex flex-col gap-1 text-sm">
              {s.removed.map((l, i) => (
                <li key={`r${i}`} className="flex items-start gap-2 text-status-off-track">
                  <Minus className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="sr-only">Saiu: </span>
                    <del>{l}</del>
                  </span>
                </li>
              ))}
              {s.added.map((l, i) => (
                <li key={`a${i}`} className="flex items-start gap-2 text-status-on-track">
                  <Plus className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="sr-only">Entrou: </span>
                    <ins className="no-underline">{l}</ins>
                  </span>
                </li>
              ))}
              {s.kept.map((l, i) => (
                <li key={`k${i}`} className="pl-6 text-muted-foreground">
                  {l}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
