import type { Metadata } from "next";
import Link from "next/link";
import { FilePenLine, History } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { executionQueries } from "@/domains/execution";

export const metadata: Metadata = { title: "Plano Estratégico" };

const when = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

/** Tela 9, Plano Estratégico (HU-EXE-14): leitura da versão publicada, rascunho e histórico com comparação. */
export default async function PlanoPage({ params, searchParams }: PageProps<"/app/[org]/execucao/plano">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const version = typeof sp.versao === "string" && /^\d+$/.test(sp.versao) ? Number(sp.versao) : undefined;
  const plan = executionQueries.plan(authz, { version });
  const base = `/app/${org}/execucao/plano`;

  if (!plan) return <p className="rounded-2xl border p-6 text-sm">Seu papel não lê o Plano Estratégico.</p>;

  return (
    <div className="flex flex-col gap-6">
      {sp.feito === "publicado" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Versão {plan.currentVersion} publicada. Todos os membros foram avisados.
        </p>
      )}

      {plan.draft && (
        <section aria-labelledby="rascunho" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-5">
          <div className="flex flex-col gap-1">
            <h2 id="rascunho" className="font-bold">
              Rascunho
            </h2>
            <p className="text-sm text-muted-foreground">
              {plan.draft.empty ? "Em branco." : plan.draft.changed ? "Tem mudanças que ainda não foram publicadas." : "Igual à versão publicada."} Só quem gerencia o plano vê o rascunho.
            </p>
          </div>
          <Button asChild>
            <Link href={`${base}/rascunho`}>
              <FilePenLine aria-hidden />
              Editar rascunho
            </Link>
          </Button>
        </section>
      )}

      {plan.versionMissing ? (
        <p className="rounded-2xl border p-6 text-sm">Esta versão não existe. <Link href={base} className="font-semibold underline">Ver a versão vigente</Link>.</p>
      ) : !plan.published ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-6">
          <h2 className="text-lg font-bold">O Plano Estratégico ainda não foi publicado</h2>
          {plan.canManage ? (
            <>
              <p className="text-muted-foreground">
                O editor tem uma seção para propósito, valores, foco de mercado, meta de longo prazo, retrato em 3 anos, plano do ano, público-alvo e diferenciais, cada uma com um exemplo escrito pela Hype.
              </p>
              <Button asChild>
                <Link href={`${base}/rascunho`}>Começar o plano com os exemplos da Hype</Link>
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">Quando a direção publicar a primeira versão, ela aparece aqui para todos.</p>
          )}
        </section>
      ) : (
        <article aria-labelledby="plano" className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 id="plano" className="text-2xl font-bold">
              Plano Estratégico · versão {plan.published.version}
            </h2>
            <p className="text-sm text-muted-foreground">
              {plan.published.current ? "Versão vigente" : "Versão anterior"}, publicada em {when(plan.published.publishedAt)} por {plan.published.publishedByName}. {plan.published.changeNote}
            </p>
            {!plan.published.current && (
              <Link href={base} className="w-fit text-sm font-semibold hover:underline">
                Ver a versão vigente ({plan.currentVersion})
              </Link>
            )}
          </header>
          <div className="grid gap-4 lg:grid-cols-2">
            {plan.published.sections
              .filter((s) => s.lines.length > 0)
              .map((s) => (
                <section key={s.key} aria-labelledby={`secao-${s.key}`} className="flex flex-col gap-2 rounded-2xl border p-5">
                  <h3 id={`secao-${s.key}`} className="font-bold">
                    {s.label}
                  </h3>
                  <ul className="flex flex-col gap-1 text-sm">
                    {s.lines.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        </article>
      )}

      {plan.versions.length > 0 && (
        <section aria-labelledby="historico" className="flex flex-col gap-3">
          <h2 id="historico" className="flex items-center gap-2 text-lg font-bold">
            <History className="size-5" aria-hidden />
            Histórico de versões
          </h2>
          <ul className="divide-y rounded-2xl border">
            {plan.versions.map((v) => (
              <li key={v.version} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="flex flex-col gap-1">
                  <Link href={`${base}?versao=${v.version}`} className="font-semibold hover:underline">
                    Versão {v.version}
                    {v.version === plan.currentVersion ? " (vigente)" : ""}
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    {when(v.publishedAt)} · {v.publishedByName} · {v.changeNote}
                  </span>
                </div>
                {v.version > 1 && (
                  <Link href={`${base}/comparar?de=${v.version - 1}&para=${v.version}`} className="text-sm font-semibold hover:underline">
                    Comparar com a versão {v.version - 1}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
