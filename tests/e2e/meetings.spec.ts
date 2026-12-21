import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const REUNIOES = "/app/nuvem-agil/execucao/reunioes";

test("tela 10: a colaboradora vê a série da equipe, a próxima reunião e o histórico com nota média", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(REUNIOES);
  await expect(page.getByRole("heading", { name: "Reunião semanal de Pré-vendas" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Próxima:/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova série" })).toHaveCount(0);
  await expect(page.getByText(/nota 8,0 · 3 presente\(s\)/).first()).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Ata da última reunião.
  await page.getByRole("region", { name: "Histórico" }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: "Ata" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Testar dois novos assuntos de e-mail frio" })).toBeVisible();
  await expect(page.getByText(/A Constru Fácil renovou/)).toBeVisible();
});

test("RN-EXE-040: quem não conduz vê a pauta, mas não o botão de iniciar", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(REUNIOES);
  await page.getByRole("link", { name: /^Próxima:/ }).click();
  await expect(page.getByRole("heading", { name: "Pauta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Iniciar reunião" })).toHaveCount(0);
  await expect(page.getByText(/A reunião começa quando Rafael Tavares/)).toBeVisible();
});

test("reunião de equipe fora do escopo responde 404", async ({ browser }) => {
  const manager = await browser.newPage();
  await enterAs(manager, "Rafael");
  await manager.goto(REUNIOES);
  await manager.getByRole("link", { name: "Fechamento", exact: true }).click();
  await expect(manager.getByRole("heading", { name: "Reuniões · Fechamento" })).toBeVisible();
  await manager.getByRole("link", { name: /^Próxima:/ }).click();
  await manager.waitForURL(/\/reunioes\/[0-9a-f-]{36}$/);
  await expect(manager.getByRole("heading", { name: "Pauta" })).toBeVisible();
  const url = manager.url();
  await manager.close();

  const page = await browser.newPage();
  await enterAs(page, "Bianca");
  expect((await page.goto(url))?.status()).toBe(404);
  await page.close();
});
