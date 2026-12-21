import type { Metadata } from "next";

import { Container, FinalCta, PageHero, SectionHeading } from "@/components/marketing/blocks";

export const metadata: Metadata = { title: "Para empresas de software" };

const PAINS = [
  { pain: "A meta de MRR existe, mas ninguém sabe na terça se a semana vai bem.", answer: "Painel semanal calculado do CRM, com meta e status em cada linha." },
  { pain: "O SDR agenda, o closer fecha, e o funil entre os dois é uma planilha.", answer: "Pipeline único com histórico de etapas e conversão por pessoa." },
  { pain: "A reunião de segunda vira conversa, e as decisões somem.", answer: "Pauta com tempos, issues priorizadas e tarefas com dono e prazo." },
  { pain: "O churn aparece no fim do mês, quando já é tarde.", answer: "Carteiras com renovações e saúde de cada cliente, com as evidências." },
  { pain: "Cada ferramenta conta uma versão diferente dos números.", answer: "Um motor de métricas só, lido por todos os módulos." },
];

const METRICS = ["Novos leads", "Reuniões agendadas", "Oportunidades criadas", "Conversão por etapa", "Valor ganho", "Ciclo médio de venda", "MRR novo", "Churn de MRR"];

export default function ParaEmpresasDeSoftwarePage() {
  return (
    <>
      <PageHero
        eyebrow="Para quem é"
        title="Feito para empresas de software com time pequeno."
        text="Fundadores e líderes comerciais que já vendem, têm SDR e closer, e precisam que a estratégia chegue na rotina sem contratar uma área de operações."
      />
      <Container className="flex flex-col gap-8 pb-16">
        <SectionHeading title="Problemas que conhecemos de perto" />
        <div className="grid gap-4 md:grid-cols-2">
          {PAINS.map((p) => (
            <div key={p.pain} className="flex flex-col gap-3 rounded-2xl border p-6">
              <p className="text-lg font-semibold">“{p.pain}”</p>
              <p className="text-muted-foreground">{p.answer}</p>
            </div>
          ))}
        </div>
      </Container>
      <section className="border-t bg-secondary">
        <Container className="flex flex-col gap-6 py-16">
          <SectionHeading
            title="Indicadores de partida"
            text="Um catálogo inicial pensado para SaaS B2B. Cada empresa ajusta os seus."
          />
          <ul className="flex flex-wrap gap-2">
            {METRICS.map((m) => (
              <li key={m} className="rounded-full border border-border-strong bg-card px-4 py-2 text-sm font-semibold">
                {m}
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <FinalCta />
    </>
  );
}
