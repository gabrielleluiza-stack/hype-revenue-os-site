/**
 * Contatos oficiais, os mesmos do site da Hype Consultorias. Altere só aqui.
 * O formulário de contato não tem backend: a mensagem segue pelo WhatsApp ou e-mail do próprio visitante.
 */
export const SITE = {
  product: "Hype Revenue OS",
  company: "Hype Consultorias",
  tagline: "Estratégia em execução, toda semana.",
  email: "contatohype@icloud.com",
  phoneDisplay: "+55 47 92003-4360",
  whatsappNumber: "5547920034360",
};

export function whatsappLink(message: string): string {
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function mailLink(subject: string, body: string): string {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
