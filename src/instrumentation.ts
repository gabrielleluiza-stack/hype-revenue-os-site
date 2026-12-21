import { assertSafeToStart, config } from "@/core/config/env";

/** Roda uma vez quando o servidor Next.js inicia. Impede o modo demo em produção. */
export function register() {
  assertSafeToStart(config);
}
