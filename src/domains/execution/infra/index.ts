import "server-only";

import { config } from "@/core/config/env";
import { readDemoDb, writeDemoDb } from "@/demo/store";

import type { ExecutionTables } from "../types";

/** Porta de dados da execução. Etapa 6: adaptador Supabase (ADR-003). */
export type ExecutionStore = {
  read(): Readonly<ExecutionTables>;
  transaction<T>(fn: (tx: ExecutionTables) => T): T;
};

const demoStore: ExecutionStore = { read: () => readDemoDb(), transaction: (fn) => writeDemoDb(fn) };

export function getExecutionStore(): ExecutionStore {
  if (config.dataSource === "demo") return demoStore;
  throw new Error("DATA_SOURCE=supabase ainda não tem adaptador: ele chega na Etapa 6.");
}
