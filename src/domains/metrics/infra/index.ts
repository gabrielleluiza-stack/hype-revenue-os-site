import "server-only";

import { config } from "@/core/config/env";
import { readDemoDb, writeDemoDb } from "@/demo/store";

import type { MetricsTables } from "../types";

/** Porta de dados do motor de métricas. Etapa 6: adaptador Supabase (ADR-003). */
export type MetricsStore = {
  read(): Readonly<MetricsTables>;
  transaction<T>(fn: (tx: MetricsTables) => T): T;
};

const demoStore: MetricsStore = {
  read: () => readDemoDb(),
  transaction: (fn) => writeDemoDb(fn),
};

export function getMetricsStore(): MetricsStore {
  if (config.dataSource === "demo") return demoStore;
  throw new Error(
    "DATA_SOURCE=supabase ainda não tem adaptador: ele chega na Etapa 6.",
  );
}
