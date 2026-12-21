import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { requireOrgContext } from "@/core/tenant/context";
import { readDemoDb } from "@/demo/store";

export const metadata: Metadata = { title: "Configurações" };

const WEEKDAYS = ["", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"];
const MONTHS = ["", "janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const STATUS: Record<string, string> = { trial: "Em avaliação", active: "Ativa", suspended: "Suspensa", archived: "Arquivada" };

export default async function OrganizacaoPage({ params }: PageProps<"/app/[org]/configuracoes">) {
  const { org } = await params;
  const { organization, roleNames, user } = await requireOrgContext(org);
  const row = readDemoDb().organizations.find((o) => o.id === organization.id)!;

  const facts = [
    ["Nome", row.name],
    ["Endereço no app", `/app/${row.slug}`],
    ["Segmento", organization.segment],
    ["Situação", STATUS[row.status]],
    ["Fuso horário", row.timezone],
    ["Semana começa na", WEEKDAYS[row.week_starts_on]],
    ["Ano fiscal começa em", MONTHS[row.fiscal_year_start_month]],
    ["Moeda", row.default_currency],
    ["Pessoas (sem desligadas)", String(organization.headcount)],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <section aria-labelledby="dados-org" className="flex flex-col gap-4 rounded-2xl border p-6">
        <h2 id="dados-org" className="text-xl font-bold">
          Dados da organização
        </h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          A semana e o ano fiscal definem os períodos do Painel Semanal de Indicadores e dos ciclos trimestrais.
        </p>
      </section>
      <section aria-labelledby="seu-acesso" className="flex flex-col gap-3 rounded-2xl border p-6">
        <h2 id="seu-acesso" className="text-xl font-bold">
          Seu acesso
        </h2>
        <p className="font-medium">{user.fullName}</p>
        <div className="flex flex-wrap gap-2">
          {roleNames.map((r) => (
            <Badge key={r} variant="outline">
              {r}
            </Badge>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          O que cada papel pode fazer está em{" "}
          <Link href={`/app/${org}/configuracoes/papeis`} className="font-semibold text-foreground underline">
            Papéis e permissões
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
