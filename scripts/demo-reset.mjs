#!/usr/bin/env node
// Apaga os dados de demonstração salvos (.demo-data/). Na próxima leitura, o app volta aos dados fictícios iniciais.
import { rmSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const dir = resolve(process.env.DEMO_DATA_DIR ?? ".demo-data");
if (existsSync(dir)) {
  rmSync(dir, { recursive: true, force: true });
  console.log(`Dados de demonstração apagados (${dir}). O app volta aos dados iniciais.`);
} else {
  console.log("Nada a apagar: os dados de demonstração já estão no estado inicial.");
}
