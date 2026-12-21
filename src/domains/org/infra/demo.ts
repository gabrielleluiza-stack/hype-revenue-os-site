import "server-only";

import { readDemoDb, writeDemoDb } from "@/demo/store";

import type { OrgTables } from "../types";

/** Adaptador do modo demonstração: arquivo local em .demo-data/ (D-12). Sem segurança de produção. */
export const demoOrgStore = {
  read: (): Readonly<OrgTables> => readDemoDb(),
  transaction: <T>(fn: (tx: OrgTables) => T): T => writeDemoDb(fn),
};
