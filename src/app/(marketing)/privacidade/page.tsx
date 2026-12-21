import type { Metadata } from "next";

import { Container, PageHero } from "@/components/marketing/blocks";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Privacidade" };

export default function PrivacidadePage() {
  return (
    <>
      <PageHero
        eyebrow="Privacidade"
        title="Política de privacidade"
        text="Rascunho provisório para o ambiente local. Não passou por revisão jurídica e não vale como política oficial."
      />
      <Container className="flex max-w-3xl flex-col gap-4 pb-20">
        <Badge variant="accent">Rascunho sem revisão jurídica</Badge>
        <p>
          Este site local não coleta dados. O formulário de contato não envia nada a um servidor: ele abre o WhatsApp ou o
          e-mail de quem preenche, com a mensagem pronta para revisão.
        </p>
        <p>
          A área de demonstração usa apenas dados fictícios, guardados no próprio computador onde a aplicação roda.
        </p>
        <p className="text-muted-foreground">
          A política definitiva, com controlador, operadores, bases legais, prazos de retenção e direitos do titular, depende
          de decisões ainda pendentes (L-18) e entra antes do primeiro cliente.
        </p>
      </Container>
    </>
  );
}
