// Falha se termos da EOS Worldwide aparecerem no código ou em textos de interface (D-11).
// Lista derivada da coluna "Termo EOS a evitar" de docs/00-governance/glossary.md.
// Para mudar a lista, altere o glossário primeiro (com entrada no decision-log).
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const ROOTS = ["src", "supabase", "tests", "public"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs", ".jsx", ".json", ".md", ".mdx", ".css", ".sql", ".yaml", ".yml", ".html", ".txt"]);

// Siglas e palavras curtas: maiúsculas exatas, palavra inteira (evita falso positivo em "ids").
const caseSensitive = ["EOS", "IDS", "GWC", "L10", "V/TO", "VTO", "Rock", "Rocks", "Visionary", "Integrator"];
// Expressões: qualquer caixa.
const caseInsensitive = [
  "Level 10", "Accountability Chart", "People Analyzer", "Traction", "Vision/Traction",
  "Issues Solving Track", "Core Focus", "Core Target", "10-Year Target", "3-Year Picture", "3 Uniques",
  "Quarterly Conversation", "Quarterly Pulsing", "Focus Day", "Vision Building", "Six Key Components",
  "Process Documenter", "Delegate and Elevate", "90-Day World",
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const patterns = [
  ...caseSensitive.map((t) => ({ term: t, re: new RegExp(`(?<![A-Za-z0-9_])${escape(t)}(?![A-Za-z0-9_])`) })),
  ...caseInsensitive.map((t) => ({ term: t, re: new RegExp(`(?<![A-Za-z0-9_])${escape(t)}(?![A-Za-z0-9_])`, "i") })),
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (EXTENSIONS.has(extname(name))) yield path;
  }
}

const findings = [];
for (const root of ROOTS.filter((r) => existsSync(r))) {
  for (const file of walk(root)) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const { term, re } of patterns) if (re.test(line)) findings.push(`${file}:${i + 1}  "${term}"`);
    });
  }
}

if (findings.length) {
  console.error("Termos da EOS Worldwide encontrados (use os nomes de docs/00-governance/glossary.md):");
  for (const f of findings) console.error(`  ${f}`);
  process.exit(1);
}
console.log("Nomenclatura ok: nenhum termo proibido em " + ROOTS.join(", ") + ".");
