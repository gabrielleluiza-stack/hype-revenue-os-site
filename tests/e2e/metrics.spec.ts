import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const PAINEL = "/app/nuvem-agil/execucao/painel";
const METAS = "/app/nuvem-agil/metas";

test("tela 3: a colaboradora vê o painel da equipe, com status em ícone e texto, e lança só a própria linha", async ({
  page,
}) => {
  await enterAs(page, "Bianca");
  await page.goto(PAINEL);
  await expect(
    page.getByRole("heading", {
      name: "Painel Semanal de Indicadores · Painel de Pré-vendas",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Painel da empresa" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("list", { name: "Legenda dos status" }),
  ).toBeVisible();
  const own = page.getByRole("link", {
    name: /^Reuniões agendadas, Bianca Lemos, .*Lançar ou corrigir$/,
  });
  await expect(own.first()).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: /^Reuniões agendadas, Diego Martins, .*Lançar ou corrigir$/,
    }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("link", {
        name: /^Reuniões agendadas, Diego Martins, .*Sem valor/,
      })
      .first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Montar painel" })).toHaveCount(
    0,
  );
  await expectNoHorizontalScroll(page);
});

test("tela 3: a grade é navegável pelo teclado até a célula", async ({
  page,
}) => {
  await enterAs(page, "Rafael");
  await page.goto(`${PAINEL}`);
  const firstCell = page.locator("table td a").first();
  await firstCell.focus();
  await expect(firstCell).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/painel\/lancar\?linha=/);
  await expect(
    page.getByRole("heading", { name: "Histórico da célula" }),
  ).toBeVisible();
});

test("RN-EXE-016: a métrica com nova versão mostra as versões e a quebra da série", async ({
  page,
}) => {
  await enterAs(page, "Marina");
  await page.goto(METAS);
  await expect(
    page.getByRole("heading", { name: "Catálogo de métricas" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Chamados de suporte abertos/ }).click();
  await expect(page.getByRole("heading", { name: "Versões" })).toBeVisible();
  await expect(page.getByText(/^Versão 2 ·/)).toBeVisible();
  await expect(page.getByText("Versão 2 a partir desta semana")).toBeVisible();
});

test("RN-EXE-010: a correção semeada aparece no histórico com o valor anterior", async ({
  page,
}) => {
  await enterAs(page, "Rafael");
  await page.goto(PAINEL);
  await page.getByRole("link", { name: "Painel de Pré-vendas" }).click();
  await expect(
    page.getByRole("heading", { name: /Painel de Pré-vendas$/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: /^Leads aceitos, Pré-vendas, .*corrigido/ })
    .first()
    .click();
  await expect(page.getByText("Substituído")).toBeVisible();
  await expect(
    page.getByText(/Motivo da correção: Os leads do evento/),
  ).toBeVisible();
});

test("a célula de outra organização responde 404", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto(PAINEL);
  await page.locator("table td a").first().click();
  await page.waitForURL(/lancar/);
  const response = await page.goto(
    new URL(page.url()).pathname.replace("nuvem-agil", "litoral-dados") +
      new URL(page.url()).search,
  );
  expect(response?.status()).toBe(404);
});

test("colaboradora não abre a criação de métrica nem a montagem do painel", async ({
  page,
}) => {
  await enterAs(page, "Bianca");
  expect((await page.goto(`${METAS}/nova`))?.status()).toBe(404);
  expect((await page.goto(`${PAINEL}/montar`))?.status()).toBe(404);
});
