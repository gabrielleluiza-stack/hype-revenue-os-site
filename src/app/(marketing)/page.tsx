import Link from "next/link";
import { ArrowRight, CalendarCheck, CheckCircle2, Handshake, Target } from "lucide-react";

import { Container, FinalCta, SectionHeading, SHAPE_COLORS } from "@/components/marketing/blocks";
import { PILLARS, QUESTIONS } from "@/components/marketing/product-data";
import { Button } from "@/components/ui/button";

function HeroArt() {
  const rows = [
    { label: "Novos leads", value: "142", ok: true },
    { label: "Reuniões agendadas", value: "38", ok: true },
    { label: "Valor ganho", value: "R$ 61 mil", ok: false },
    { label: "Tarefas vencidas", value: "4", ok: true },
  ];
  return (
    <div aria-hidden className="relative mx-auto h-[380px] w-full max-w-md sm:h-[440px]">
      <span className="absolute left-0 top-0 size-28 rounded-full bg-sun sm:size-36" />
      <span className="absolute bottom-2 left-6 h-36 w-20 bg-leaf" />
      <span className="absolute right-0 top-1/2 size-24 bg-coral" />
      <div className="absolute inset-x-6 top-12 flex flex-col gap-3 rounded-3xl border border-border-strong bg-card p-5 sm:inset-x-10 sm:top-16">
        <p className="flex items-center gap-2 text-sm font-bold">
          <CalendarCheck className="size-4" /> Reunião semanal · indicadores
        </p>
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
            <span>{r.label}</span>
            <span className="flex items-center gap-2 font-semibold">
              {r.value}
              <span className={`size-2.5 rounded-full ${r.ok ? "bg-status-on-track" : "bg-status-off-track"}`} />
            </span>
          </div>
        ))}
        <p className="rounded-xl bg-accent px-3 py-2 text-xs font-semibold">
          Issue: valor ganho abaixo da meta há 2 semanas
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Para empresas de software com time pequeno
          </p>
          <h1 className="text-5xl font-bold leading-[1.02] sm:text-7xl">
            Estratégia em execução, <span className="text-gradient-brand">toda semana.</span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            O Hype Revenue OS liga as prioridades do trimestre, os indicadores, a reunião semanal e o CRM. O número que
            entra no pipeline é o mesmo que aparece na reunião, e cada decisão vira tarefa com dono e prazo.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/entrar">
                Abrir a demonstração <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/produto">Conhecer o produto</Link>
            </Button>
          </div>
        </div>
        <HeroArt />
      </Container>

      <section className="border-y">
        <Container className="grid gap-px py-0 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <div key={p.title} className="flex flex-col gap-3 py-10 sm:px-6">
              <span className={`size-8 ${SHAPE_COLORS[i]} ${i % 2 === 0 ? "rounded-full" : ""}`} aria-hidden />
              <h2 className="text-xl font-bold">{p.title}</h2>
              <p className="text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </Container>
      </section>

      <Container className="flex flex-col gap-10 py-16 sm:py-24">
        <SectionHeading
          title="Cinco perguntas, uma resposta conectada"
          text="Ferramentas soltas respondem uma pergunta cada. Aqui as respostas falam entre si."
        />
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {QUESTIONS.map((item, i) => (
            <li key={item.q} className="flex flex-col gap-2 rounded-2xl border p-6">
              <span className="text-sm font-semibold text-muted-foreground">0{i + 1}</span>
              <h3 className="text-lg font-bold">{item.q}</h3>
              <p className="text-muted-foreground">{item.a}</p>
            </li>
          ))}
        </ol>
      </Container>

      <section className="border-t bg-secondary">
        <Container className="flex flex-col gap-10 py-16 sm:py-24">
          <SectionHeading title="O ciclo que o produto sustenta" />
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Target, title: "Defina", text: "Prioridades trimestrais com dono e critério de sucesso, ligadas às metas." },
              { icon: Handshake, title: "Opere", text: "O CRM registra o trabalho do time e calcula os indicadores sozinho." },
              { icon: CalendarCheck, title: "Ajuste", text: "Na reunião semanal, desvios viram issues e decisões viram tarefas." },
            ].map((s) => (
              <div key={s.title} className="flex flex-col gap-3 rounded-2xl border bg-background p-6">
                <s.icon className="size-6" aria-hidden />
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {["Projetado para isolar os dados de cada empresa no banco", "Histórico de indicadores que não se apaga", "Nenhuma ação de IA sem aprovação humana"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-status-on-track" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <FinalCta />
    </>
  );
}
