import type { Metadata } from "next";

import { Container, PageHero } from "@/components/marketing/blocks";
import { ContactForm } from "@/components/marketing/contact-form";

export const metadata: Metadata = { title: "Contato" };

function initialNeed(params: { plano?: string | string[]; assunto?: string | string[] }): string {
  const plano = typeof params.plano === "string" ? params.plano : undefined;
  if (plano && /^[A-Za-z]{3,20}$/.test(plano)) return `Quero ser cliente piloto do plano ${plano}.`;
  if (params.assunto === "implementacao") return "Quero conversar sobre a implantação com a Hype.";
  return "";
}

export default async function ContatoPage({ searchParams }: PageProps<"/contato">) {
  const params = await searchParams;
  return (
    <>
      <PageHero
        eyebrow="Contato"
        title="Vamos conversar sobre a sua operação?"
        text="Conte um pouco sobre a empresa. A mensagem segue pelo seu WhatsApp ou e-mail, e a Hype responde por lá."
      />
      <Container className="max-w-4xl pb-20">
        <ContactForm initialNeed={initialNeed(params)} />
      </Container>
    </>
  );
}
