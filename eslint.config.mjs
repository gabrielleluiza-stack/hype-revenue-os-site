import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Fronteiras do monólito modular (ADR-001).
 * - Outros módulos só importam um domínio ou capacidade pelo index.ts público:
 *   `@/domains/crm` é permitido; `@/domains/crm/commands/move-deal` não é.
 * - Dentro de um domínio, use imports relativos (./commands/...).
 * - `core` não conhece domínios nem capacidades.
 */
const deepModuleImport = {
  group: ["@/domains/*/**", "@/capabilities/*/**"],
  message:
    "Importe outro domínio só pelo index.ts público (ex.: '@/domains/crm'). Dentro do próprio domínio, use import relativo.",
};
const climbingImport = {
  group: ["../../*", "../../../*", "../../../../*"],
  message:
    "Não suba mais de um nível com import relativo. Para usar outro módulo, importe pelo alias '@/...' e pelo index.ts público.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [deepModuleImport] }],
    },
  },
  {
    files: ["src/domains/**/*.{ts,tsx}", "src/capabilities/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [deepModuleImport, climbingImport] }],
    },
  },
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            deepModuleImport,
            {
              group: ["@/domains", "@/domains/*", "@/capabilities", "@/capabilities/*", "@/app/**", "@/components/**"],
              message: "core é a base: não pode depender de domínios, capacidades nem da interface.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);

export default eslintConfig;
