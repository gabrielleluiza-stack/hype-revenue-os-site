import type { Metadata } from "next";
import { Database, Terminal } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { demoStoreInfo, readDemoDb } from "@/demo/store";

import { resetDemoDataAction } from "../actions";
import { ResetDemoButton } from "../_components/reset-demo";

export const metadata: Metadata = { title: "Dados de demonstração" };

export default async function DadosDemoPage({ params, searchParams }: PageProps<"/app/[org]/configuracoes/dados-demo">) {
  const { org } = await params;
  const { reiniciado } = await searchParams;
  const { organization } = await requireOrgContext(org);
  const db = readDemoDb();
  const info = demoStoreInfo();
  const mine = <T extends { organization_id: string | null }>(rows: readonly T[]) =>
    rows.filter((r) => r.organization_id === organization.id).length;

  const counts = [
    ["Pessoas", mine(db.org_people)],
    ["Departamentos", mine(db.departments)],
    ["Equipes", mine(db.teams)],
    ["Cargos", mine(db.job_positions)],
    ["Papéis", mine(db.roles)],
    ["Alterações registradas", mine(db.audit_log)],
    ["Eventos de domínio", mine(db.outbox_events)],
  ] as const;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="titulo-dados" className="flex flex-col gap-4 rounded-2xl border p-6">
        <div className="flex items-center gap-2">
          <Database className="size-5" aria-hidden />
          <h2 id="titulo-dados" className="text-xl font-bold">
            Onde ficam os dados
          </h2>
        </div>
        <p className="text-sm">
          Os dados são fictícios e ficam só neste computador, num arquivo fora do Git. Não há banco de dados, backup,
          isolamento por RLS nem login: é uma demonstração. O banco real (Supabase) chega numa etapa própria.
        </p>
        <p className="break-all rounded-xl bg-secondary px-4 py-3 font-mono text-xs">{info.path}</p>
        <p className="text-sm text-muted-foreground">
          {info.savedAt
            ? `Última alteração salva em ${new Date(info.savedAt).toLocaleString("pt-BR")}.`
            : "Nenhuma alteração salva: você está vendo os dados iniciais."}
        </p>
        {reiniciado === "1" && (
          <p role="status" className="rounded-xl bg-accent px-4 py-3 text-sm font-medium">
            Dados reiniciados.
          </p>
        )}
        <ResetDemoButton action={resetDemoDataAction.bind(null, org)} />
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Terminal className="mt-0.5 size-4 shrink-0" aria-hidden />
          No terminal, o mesmo efeito: <code className="font-mono">npm run demo:reset</code>
        </p>
      </section>
      <section aria-labelledby="titulo-contagem" className="flex flex-col gap-4 rounded-2xl border p-6">
        <h2 id="titulo-contagem" className="text-xl font-bold">
          {organization.name} em números
        </h2>
        <dl className="grid grid-cols-2 gap-4">
          {counts.map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-display text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
