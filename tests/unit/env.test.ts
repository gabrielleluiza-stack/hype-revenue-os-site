import { describe, expect, it } from "vitest";

import { assertSafeToStart, parseConfig } from "@/core/config/env";

describe("configuração do ambiente", () => {
  it("usa demo por padrão", () => {
    expect(parseConfig({})).toEqual({ dataSource: "demo", nodeEnv: "development" });
  });

  it("aceita supabase", () => {
    expect(parseConfig({ DATA_SOURCE: "supabase" }).dataSource).toBe("supabase");
  });

  it("recusa valores desconhecidos com mensagem em português", () => {
    expect(() => parseConfig({ DATA_SOURCE: "firebase" })).toThrow(/Configuração inválida/);
  });

  it("impede o modo demonstração em produção", () => {
    const config = parseConfig({ DATA_SOURCE: "demo", NODE_ENV: "production" });
    expect(() => assertSafeToStart(config)).toThrow(/não pode rodar com NODE_ENV=production/);
  });

  it("permite o modo demonstração em desenvolvimento", () => {
    expect(() => assertSafeToStart(parseConfig({ NODE_ENV: "development" }))).not.toThrow();
  });
});
