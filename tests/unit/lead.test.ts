import { describe, expect, it } from "vitest";

import { buildLeadMessage, validateLead, type Lead } from "@/lib/lead";

const valid: Lead = {
  name: "Ana",
  company: "Exemplo SaaS",
  email: "ana@exemplo.example",
  whatsapp: "(47) 99999-0000",
  role: "CEO",
  need: "Organizar a reunião semanal",
};

describe("formulário de contato", () => {
  it("aceita um contato completo", () => {
    expect(validateLead(valid)).toEqual({});
  });

  it("exige todos os campos", () => {
    expect(Object.keys(validateLead({ ...valid, name: " ", need: "" }))).toEqual(["name", "need"]);
  });

  it("valida e-mail e WhatsApp com DDD", () => {
    const errors = validateLead({ ...valid, email: "ana@", whatsapp: "9999" });
    expect(errors.email).toMatch(/e-mail válido/);
    expect(errors.whatsapp).toMatch(/DDD/);
  });

  it("monta a mensagem com todos os dados", () => {
    expect(buildLeadMessage(valid)).toContain("Empresa: Exemplo SaaS");
  });
});
