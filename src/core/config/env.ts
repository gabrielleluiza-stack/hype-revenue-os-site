import { z } from "zod";

/**
 * Configuração lida do ambiente (.env.local). Fonte única: nenhum outro arquivo lê process.env.
 *
 * DATA_SOURCE
 *   demo      dados fictícios, sem banco e SEM autenticação real. Só para uso local.
 *   supabase  Supabase local com Auth e RLS (entra na Etapa 6).
 *
 * Não existe perfil de terminologia: os rótulos seguem docs/00-governance/glossary.md (D-11).
 */
const schema = z.object({
  DATA_SOURCE: z.enum(["demo", "supabase"]).default("demo"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type AppConfig = {
  dataSource: "demo" | "supabase";
  nodeEnv: "development" | "test" | "production";
};

export function parseConfig(env: Record<string, string | undefined>): AppConfig {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuração inválida no .env.local: ${issues}`);
  }
  return {
    dataSource: parsed.data.DATA_SOURCE,
    nodeEnv: parsed.data.NODE_ENV,
  };
}

/**
 * O modo demonstração não tem autenticação nem segurança.
 * Ele nunca pode rodar como servidor de produção.
 */
export function assertSafeToStart(config: AppConfig): void {
  if (config.dataSource === "demo" && config.nodeEnv === "production") {
    throw new Error(
      "DATA_SOURCE=demo não pode rodar com NODE_ENV=production: o modo demonstração não tem autenticação nem segurança. " +
        "Use `npm run dev` para a demonstração local.",
    );
  }
}

export const config: AppConfig = parseConfig({
  DATA_SOURCE: process.env.DATA_SOURCE,
  NODE_ENV: process.env.NODE_ENV,
});
