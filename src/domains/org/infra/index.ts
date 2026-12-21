import "server-only";

import { config } from "@/core/config/env";

import type { OrgTables } from "../types";
import { demoOrgStore } from "./demo";

/**
 * Porta de dados do domínio org. O adaptador muda com DATA_SOURCE; consultas e comandos não mudam.
 * Etapa 6: adaptador supabase com withUserTransaction (ADR-003), RLS e triggers fazendo o mesmo papel.
 */
export type OrgStore = {
  read(): Readonly<OrgTables>;
  /** Tudo dentro da função entra junto ou nada entra. */
  transaction<T>(fn: (tx: OrgTables) => T): T;
};

export function getOrgStore(): OrgStore {
  if (config.dataSource === "demo") return demoOrgStore;
  throw new Error("DATA_SOURCE=supabase ainda não tem adaptador: ele chega na Etapa 6.");
}
