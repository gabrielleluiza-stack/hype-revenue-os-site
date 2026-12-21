import type { Metadata } from "next";
import Link from "next/link";

import { Container, FinalCta, PageHero } from "@/components/marketing/blocks";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Implementação com a Hype" };

const STEPS = [
  { title: "Diagnóstico", text: "Entendemos a operação comercial e os indicadores que importam." },
  { title: "Estruturação", text: "Desenhamos prioridades, métricas, pipeline e a pauta da reunião semanal." },
  { title: "Implantação", text: "Configuramos o Hype Revenue OS e importamos contatos e negócios por CSV." },
  { title: "Acompanhamento", text: "Participamos das primeiras reuniões e ajustamos o que for preciso." },
];

export default function ImplementacaoPage() {
  return (
    <>
      <PageHero
        eyebrow="Implementação"
        title="Do primeiro login à primeira reunião, com quem já fez isso."
        text="A Hype Consultorias estrutura operações comerciais e pode conduzir a implantação do produto na sua empresa."
      />
      <Container className="flex flex-col gap-8 pb-16">
        <ol className="grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-2 rounded-2xl border p-6">
              <span className="text-sm font-semibold text-muted-foreground">Etapa {i + 1}</span>
              <h2 className="text-xl font-bold">{s.title}</h2>
              <p className="text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
        <Button asChild variant="outline" className="self-start">
          <Link href="/contato?assunto=implementacao">Conversar sobre implantação</Link>
        </Button>
      </Container>
      <FinalCta />
    </>
  );
}
