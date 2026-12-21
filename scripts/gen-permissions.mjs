#!/usr/bin/env node
/**
 * Gera src/core/authorization/matrix.generated.ts a partir de docs/05-security/permission-matrix.yaml (ADR-005).
 * O YAML é a fonte; o arquivo gerado não se edita à mão.
 *   node scripts/gen-permissions.mjs          # escreve o arquivo
 *   node scripts/gen-permissions.mjs --check  # falha se o arquivo estiver desatualizado (usado no CI)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

const root = resolve(import.meta.dirname, "..");
const source = "docs/05-security/permission-matrix.yaml";
const target = "src/core/authorization/matrix.generated.ts";

const doc = parse(readFileSync(resolve(root, source), "utf8"));
const scopes = doc.scopes;
const errors = [];

const permissions = {};
for (const [key, p] of Object.entries(doc.permissions)) {
  if (!/^[a-z_]+\.[a-z_]+\.[a-z_]+$/.test(key)) errors.push(`chave inválida: ${key}`);
  for (const s of p.allowed_scopes) if (!scopes.includes(s)) errors.push(`${key}: escopo desconhecido ${s}`);
  permissions[key] = {
    description: p.description,
    allowedScopes: p.allowed_scopes,
    sensitive: Boolean(p.sensitive),
    requiresAal2: Boolean(p.requires_aal2),
  };
}

const roles = {};
for (const [key, r] of Object.entries(doc.roles)) {
  const grants = r.permissions ?? {};
  for (const [perm, scope] of Object.entries(grants)) {
    if (!permissions[perm]) errors.push(`${key}: permissão desconhecida ${perm}`);
    else if (!permissions[perm].allowedScopes.includes(scope)) errors.push(`${key}: ${perm} não aceita escopo ${scope}`);
    if (r.member_type === "external_consultant" && /^(admin|people)\./.test(perm))
      errors.push(`${key}: consultor externo nunca recebe ${perm} (ADR-005)`);
  }
  roles[key] = { memberType: r.member_type ?? "internal", permissions: grants };
}

if (errors.length) {
  console.error(`Matriz inválida em ${source}:\n- ${errors.join("\n- ")}`);
  process.exit(1);
}

const json = (v) => JSON.stringify(v, null, 2);
const output = `// Arquivo gerado por scripts/gen-permissions.mjs a partir de ${source}.
// Não edite à mão: altere o YAML e rode \`npm run gen:permissions\`.

export const SCOPES = ${json(scopes)} as const;

export const PERMISSIONS = ${json(permissions)} as const;

export const ROLE_TEMPLATES = ${json(roles)} as const;
`;

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(resolve(root, target), "utf8");
  } catch {}
  if (current !== output) {
    console.error(`${target} está desatualizado. Rode: npm run gen:permissions`);
    process.exit(1);
  }
  console.log(`${target} confere com ${source}.`);
} else {
  writeFileSync(resolve(root, target), output);
  console.log(`Gerado ${target}: ${Object.keys(permissions).length} permissões, ${Object.keys(roles).length} papéis.`);
}
