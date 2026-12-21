import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const BASE = "/app/nuvem-agil/execucao";

test("a visão do ciclo agrupa por nível e destaca prioridade sem atualização (RN-EXE-022)", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(BASE);
  await expect(page.getByRole("heading", { name: /Prioridades Trimestrais · T\d \d{4}/ })).toBeVisible();
  for (const level of ["Empresa", "Departamento", "Equipe", "Individual"])
    await expect(page.getByRole("heading", { name: new RegExp(`^${level}`), level: 3 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Gerar 300 leads qualificados/ }).getByText(/dias sem atualização/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova prioridade" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
});

test("filtra por equipe pelo endereço", async ({ page }) => {
  await enterAs(page, "Rafael");
  await page.goto(BASE);
  await page.getByRole("combobox", { name: "Equipe" }).selectOption({ label: "Pré-vendas" });
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/equipe=/);
  await expect(page.getByRole("link", { name: /Padronizar a qualificação de leads/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Lançar o plano Enterprise/ })).toHaveCount(0);
});

test("prioridade de outra organização responde 404", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto("/app/litoral-dados/execucao");
  await page.getByRole("link", { name: /Fechar os primeiros 20 clientes/ }).click();
  await page.waitForURL(/\/prioridades\/[0-9a-f-]{36}$/);
  const response = await page.goto(new URL(page.url()).pathname.replace("litoral-dados", "nuvem-agil"));
  expect(response?.status()).toBe(404);
});

test("colaboradora não abre a tela de nova prioridade e não atualiza a de outra pessoa", async ({ page }) => {
  await enterAs(page, "Bianca");
  expect((await page.goto(`${BASE}/prioridades/nova`))?.status()).toBe(404);
  await page.goto(BASE);
  await page.getByRole("link", { name: /Padronizar a qualificação de leads/ }).click();
  await expect(page.getByRole("button", { name: "Registrar atualização" })).toHaveCount(0);
});

test("o planejamento lista o que impede encerrar o ciclo (RN-EXE-003)", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(`${BASE}/planejamento`);
  await expect(page.getByText(/prioridade\(s\) ainda aberta\(s\)/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Encerrar T/ })).toHaveCount(0);
});
