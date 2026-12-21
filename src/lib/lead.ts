export type Lead = { name: string; company: string; email: string; whatsapp: string; role: string; need: string };
export type LeadErrors = Partial<Record<keyof Lead, string>>;

export function validateLead(lead: Lead): LeadErrors {
  const errors: LeadErrors = {};
  (Object.keys(lead) as (keyof Lead)[]).forEach((k) => {
    if (!lead[k].trim()) errors[k] = "Preencha este campo.";
  });
  if (lead.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email.trim())) {
    errors.email = "Informe um e-mail válido, como nome@empresa.com.";
  }
  const digits = lead.whatsapp.replace(/\D/g, "");
  if (lead.whatsapp.trim() && (digits.length < 10 || digits.length > 13)) {
    errors.whatsapp = "Informe o número com DDD.";
  }
  return errors;
}

export function buildLeadMessage(lead: Lead): string {
  return [
    "Olá! Quero saber mais sobre o Hype Revenue OS.",
    "",
    `Nome: ${lead.name}`,
    `Empresa: ${lead.company}`,
    `E-mail: ${lead.email}`,
    `WhatsApp: ${lead.whatsapp}`,
    `Cargo: ${lead.role}`,
    `Necessidade: ${lead.need}`,
  ].join("\n");
}
