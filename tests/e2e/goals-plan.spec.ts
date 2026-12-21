import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const ORG = "/app/nuvem-agil";

test("HU-EXE-13 tela 8: a árvore de objetivos mostra desdobramentos, status pela métrica e prioridades ligadas", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(`${ORG}/metas`);
  await page.getByRole("navigation", { name: "Seções de Metas" }).getByRole("link", { name: "Objetivos" }).click();
  await expect(page).toHaveURL(/\/metas\/objetivos$/);
  const tree = page.getByRole("list", { name: "Árvore de objetivos" });
  await expect(tree.getByRole("link", { name: "Chegar a R$ 125 mil de receita recorrente mensal" })).toBeVisible();
  const children = page.getByRole("list", { name: "Desdobramentos de Chegar a R$ 125 mil de receita recorrente mensal" });
  await expect(children.getByRole("link", { name: "Fechar 3 negócios por semana" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Desdobramentos de Fechar 3 negócios por semana" }).getByRole("link", { name: "Aceitar 60 leads por semana" })).toBeVisible();
  // Bianca lê os valores da própria equipe (Pré-vendas), não os da empresa.
  await expect(page.getByText(/Receita recorrente mensal \(Empresa\): seu papel não vê os valores/)).toBeVisible();
  await expect(page.getByText(/Leads aceitos \d+ · meta 60/)).toBeVisible();
  await expectNoHorizontalScroll(page);

  await tree.getByRole("link", { name: "Chegar a R$ 125 mil de receita recorrente mensal" }).click();
  await expect(page.getByRole("heading", { name: "Como medimos" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Chegar a R$ 1,5 milhão de receita recorrente anual" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fechar objetivo" })).toHaveCount(0);
});

test("RN-EXE-027: com a métrica, a administradora vê valor e meta; fechar pede o motivo", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(`${ORG}/metas/objetivos`);
  await expect(page.getByText(/Receita recorrente mensal R\$\s?[\d,.]+ mil · meta R\$\s?125 mil|Receita recorrente mensal R\$/).first()).toBeVisible();
  await page.getByRole("link", { name: "Manter o churn mensal abaixo de 1,5%" }).click();
  await expect(page.getByText(/Critério de sucesso: Churn mensal abaixo de 1,5%/)).toBeVisible();
  await expect(page.getByLabel("Motivo")).toBeVisible();
  await page.getByRole("button", { name: "Fechar objetivo" }).click();
  await expect(page.getByText("Explique o motivo em pelo menos 3 caracteres.")).toBeVisible();
});

test("objetivo de outra organização responde 404", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(`${ORG}/metas/objetivos`);
  await page.getByRole("link", { name: "Fechar 3 negócios por semana" }).click();
  await page.waitForURL(/\/objetivos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Como medimos" })).toBeVisible();
  const response = await page.goto(new URL(page.url()).pathname.replace("nuvem-agil", "litoral-dados"));
  expect(response?.status()).toBe(404);
});

test("HU-EXE-14: o membro lê a versão publicada e não abre o rascunho", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(`${ORG}/execucao`);
  await page.getByRole("navigation", { name: "Seções da Execução" }).getByRole("link", { name: "Plano Estratégico" }).click();
  await expect(page.getByRole("heading", { name: "Plano Estratégico · versão 2" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Propósito" })).toBeVisible();
  await expect(page.getByText("Objetivo: Chegar a R$ 125 mil de receita recorrente mensal")).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar rascunho" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  const response = await page.goto(`${ORG}/execucao/plano/rascunho`);
  expect(response?.status()).toBe(404);
  const draftCompare = await page.goto(`${ORG}/execucao/plano/comparar?de=2&para=rascunho`);
  expect(draftCompare?.status()).toBe(404);
});

test("HU-EXE-14: histórico de versões com comparação por seção", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(`${ORG}/execucao/plano`);
  await expect(page.getByText("Tem mudanças que ainda não foram publicadas.", { exact: false })).toBeVisible();
  const history = page.getByRole("region", { name: "Histórico de versões" });
  await history.getByRole("link", { name: "Versão 1", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Plano Estratégico · versão 1" })).toBeVisible();
  await expect(page.getByText(/Versão anterior, publicada em/)).toBeVisible();
  await page.getByRole("link", { name: "Comparar com a versão 1" }).click();
  await expect(page.getByRole("heading", { name: "Versão 1 → Versão 2" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Diferenciais" }).getByText("Painéis prontos para o primeiro dia, sem consultoria de BI.")).toBeVisible();
});

test("RN-EXE-062: organização sem plano recebe o assistente com os exemplos da Hype", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto("/app/litoral-dados/execucao/plano");
  await expect(page.getByRole("heading", { name: "O Plano Estratégico ainda não foi publicado" })).toBeVisible();
  await page.getByRole("link", { name: "Começar o plano com os exemplos da Hype" }).click();
  await expect(page.getByText(/Plano em branco/)).toBeVisible();
  await expect(page.getByText(/Exemplo da Hype: Ajudar empresas de software/)).toBeVisible();
});

test("tela 12: o Command Center reúne prioridades, painel, issues, tarefas vencidas e objetivos", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(ORG);
  await expect(page.getByRole("heading", { name: "Prioridades da empresa" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Painel da empresa" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Issues abertas por equipe" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tarefas vencidas por pessoa" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Chegar a R$ 125 mil de receita recorrente mensal" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Plano Estratégico, versão 2" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Configuração inicial" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  await page.goto("/app/litoral-dados");
  await expect(page.getByRole("heading", { name: "Configuração inicial" })).toBeVisible();
  await expect(page.getByText("Publicar o Plano Estratégico")).toBeVisible();
});
