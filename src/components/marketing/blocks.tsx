import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)} {...props} />;
}

export function PageHero({ eyebrow, title, text }: { eyebrow?: string; title: React.ReactNode; text: string }) {
  return (
    <Container className="flex flex-col gap-5 py-14 sm:py-20">
      {eyebrow && <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{eyebrow}</p>}
      <h1 className="max-w-3xl text-4xl font-bold leading-[1.05] sm:text-6xl">{title}</h1>
      <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{text}</p>
    </Container>
  );
}

export function SectionHeading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
      {text && <p className="text-lg text-muted-foreground">{text}</p>}
    </div>
  );
}

export function FinalCta() {
  return (
    <section className="border-t bg-accent">
      <Container className="flex flex-col items-start gap-6 py-16 sm:py-20">
        <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Veja a sua próxima reunião semanal funcionando.</h2>
        <p className="max-w-xl text-lg">
          Explore a demonstração com os dados de uma empresa de software fictícia, ou fale com a Hype sobre a implantação.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/entrar">
              Abrir a demonstração <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/contato">Falar com a Hype</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}

export const SHAPE_COLORS = ["bg-sun", "bg-leaf", "bg-coral", "bg-ember"] as const;
