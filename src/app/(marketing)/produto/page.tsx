import type { Metadata } from "next";

import { Container, FinalCta, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { MODULES } from "@/components/marketing/product-data";

export const metadata: Metadata = { title: "Produto" };

const FLOW = [
  "Prioridade trimestral",
  "Métrica e meta",
  "Reunião semanal",
  "Issue resolvida",
  "Tarefa com dono",
  "Negócio no CRM",
];

export default function ProdutoPage() {
  return (
    <>
      <PageHero
        eyebrow="Produto"
        title="Um sistema, dez módulos, um mesmo fio."
        text="Cada módulo resolve uma parte da gestão. O valor está na ligação: a tarefa sabe de que reunião veio, a métrica sabe de que negócios foi calculada."
      />
      <Container className="flex flex-col gap-8 pb-16">
        <SectionHeading title="Como os módulos se ligam" />
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {FLOW.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="rounded-full border border-border-strong px-4 py-2">{step}</span>
              {i < FLOW.length - 1 && <span aria-hidden>→</span>}
            </li>
          ))}
        </ol>
      </Container>
      <section className="border-t bg-secondary">
        <Container className="grid gap-4 py-16 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <article key={m.name} className="flex flex-col gap-3 rounded-2xl border bg-background p-6">
              <m.icon className="size-6" aria-hidden />
              <h2 className="text-xl font-bold">{m.name}</h2>
              <p className="text-muted-foreground">{m.text}</p>
            </article>
          ))}
        </Container>
      </section>
      <FinalCta />
    </>
  );
}
