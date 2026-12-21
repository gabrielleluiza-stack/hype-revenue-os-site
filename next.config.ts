import type { NextConfig } from "next";

/**
 * cacheComponents e partialPrefetching (padrões do create-next-app 16.5) ficam desligados nesta fase:
 * a área privada lê a sessão em toda requisição e o ganho de cache não compensa a complexidade
 * de Suspense obrigatório em cada leitura de cookie. Reavaliar quando houver Supabase e dados reais.
 */
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
