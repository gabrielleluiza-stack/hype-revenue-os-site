import { describe, expect, it } from "vitest";

import { safeNext } from "@/core/identity/safe-next";

describe("destino depois de entrar", () => {
  it("aceita caminhos da área privada", () => {
    expect(safeNext("/app/nuvem-agil/crm")).toBe("/app/nuvem-agil/crm");
  });

  it("recusa outros sites e caminhos estranhos", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/app/../admin", "/contato", "", null, undefined]) {
      expect(safeNext(bad)).toBe("/app");
    }
  });
});

describe("proxy da área privada", () => {
  it("usa o mesmo nome de cookie da sessão de demonstração", async () => {
    const { readFileSync } = await import("node:fs");
    const proxySource = readFileSync("src/proxy.ts", "utf8");
    const sessionSource = readFileSync("src/core/identity/session.ts", "utf8");
    const name = /DEMO_SESSION_COOKIE = "([^"]+)"/;
    expect(proxySource.match(name)?.[1]).toBe(sessionSource.match(name)?.[1]);
  });
});
