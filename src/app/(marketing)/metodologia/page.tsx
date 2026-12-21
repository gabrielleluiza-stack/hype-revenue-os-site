import type { Metadata } from "next";

import { Container, FinalCta, PageHero } from "@/components/marketing/blocks";

export const metadata: Metadata = { title: "Metodologia" };

const PARTS = [
  { name: "Plano Estratégico", text: "Valores, propósito e nicho, meta de longo prazo, cenário de 3 anos e plano anual, num documento versionado." },
  { name: "Prioridades Trimestrais", text: "Poucas prioridades por ciclo trimestral, cada uma com dono, critério de sucesso e marcos." },
  { name: "Painel Semanal de Indicadores", text: "As métricas que mostram se a semana foi boa, com meta, status e histórico de 13 semanas." },
  { name: "Reunião Semanal de Gestão", text: "Mesmo dia, mesma hora, blocos com tempo. A pauta padrão da Hype pode ser editada por cada empresa." },
  { name: "Resolução de Issues", text: "Três etapas próprias: entender a causa, decidir o que fazer e agir com tarefas." },
  { name: "Mapa de Responsabilidades", text: "Quem responde por cada função, separado de cargo e de permissão de acesso." },
];

export default function MetodologiaPage() {
  return (
    <>
      <PageHero
        eyebrow="Metodologia"
        title="Prioridades trimestrais e uma reunião que decide."
        text="O produto segue um método de gestão por ciclos trimestrais e rotina semanal, com nomes e modelos próprios da Hype."
      />
      <Container className="grid gap-4 pb-16 md:grid-cols-2">
        {PARTS.map((p, i) => (
          <article key={p.name} className="flex gap-4 rounded-2xl border p-6">
            <span className="font-display text-3xl font-bold text-muted-foreground">{i + 1}</span>
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-bold">{p.name}</h2>
              <p className="text-muted-foreground">{p.text}</p>
            </div>
          </article>
        ))}
      </Container>
      <FinalCta />
    </>
  );
}
