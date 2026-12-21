import type { Metadata } from "next";
import Link from "next/link";

import { Container, PageHero } from "@/components/marketing/blocks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Planos" };

/** Nomes propostos no PRD §27. Planos e preços ainda não aprovados (D-08 pendente). */
const PLANS = [
  { name: "Essential", audience: "Pequenas equipes", focus: "CRM, metas e tarefas" },
  { name: "Growth", audience: "Empresas em expansão", focus: "Prioridades trimestrais, painel semanal e performance" },
  { name: "Scale", audience: "Operações estruturadas", focus: "Agentes de IA, automações e gestão avançada" },
  { name: "Enterprise", audience: "Organizações complexas", focus: "Governança, SSO, integrações e personalização" },
];

export default function PrecosPage() {
  return (
    <>
      <PageHero
        eyebrow="Planos"
        title="Planos em definição."
        text="Os nomes e o foco de cada plano são uma proposta. Preços e limites serão definidos com os primeiros clientes piloto."
      />
      <Container className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => (
          <article key={p.name} className="flex flex-col gap-4 rounded-2xl border p-6">
            <Badge variant="outline">Em definição</Badge>
            <h2 className="text-2xl font-bold">{p.name}</h2>
            <p className="text-sm font-semibold">{p.audience}</p>
            <p className="flex-1 text-muted-foreground">{p.focus}</p>
            <Button asChild variant="outline">
              <Link href={`/contato?plano=${p.name}`}>Quero ser piloto</Link>
            </Button>
          </article>
        ))}
      </Container>
    </>
  );
}
