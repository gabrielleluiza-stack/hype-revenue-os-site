import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const BASE = "/app/nuvem-agil/configuracoes";

test("todo membro vê o diretório; dados completos seguem o papel (ADR-005)", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(`${BASE}/pessoas`);
  await expect(page.getByRole("heading", { name: /Pessoas \(\d+\)/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nova pessoa" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  await page.getByRole("link", { name: /^Bianca Lemos/ }).click();
  await expect(page.getByText("bianca.lemos@nuvemagil.example")).toBeVisible();

  await page.goto(`${BASE}/pessoas`);
  await page.getByRole("link", { name: /^Diego Martins/ }).click();
  await expect(page.getByText(/E-mail e datas de vínculo ficam visíveis só/)).toBeVisible();
});

test("o gestor vê os dados completos da linha de gestão, e de mais ninguém", async ({ page }) => {
  await enterAs(page, "Rafael");
  await page.goto(`${BASE}/pessoas`);
  await page.getByRole("link", { name: /^Bianca Lemos/ }).click();
  await expect(page.getByText("bianca.lemos@nuvemagil.example")).toBeVisible();
  await page.goto(`${BASE}/pessoas`);
  await page.getByRole("link", { name: /^Helena Vasconcelos/ }).click();
  await expect(page.getByText(/E-mail e datas de vínculo ficam visíveis só/)).toBeVisible();
});

test("telas fora do papel respondem 404", async ({ page }) => {
  await enterAs(page, "Bianca");
  for (const path of ["pessoas/nova", "registro", "pessoas/00000000-0000-4000-8000-000000000000"]) {
    const response = await page.goto(`${BASE}/${path}`);
    expect(response?.status(), path).toBe(404);
  }
  await page.goto(BASE);
  await expect(page.getByRole("link", { name: "Registro de alterações" })).toHaveCount(0);
});

test("pessoa de outra organização responde 404 mesmo para quem é membro das duas", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto("/app/litoral-dados/configuracoes/pessoas");
  await page.getByRole("link", { name: /^Roberta Alves/ }).click();
  await page.waitForURL(/\/pessoas\/[0-9a-f-]{36}$/);
  const litoralUrl = new URL(page.url());
  const response = await page.goto(litoralUrl.pathname.replace("litoral-dados", "nuvem-agil"));
  expect(response?.status()).toBe(404);
});

test("a matriz de papéis mostra os quatro papéis e o aviso de MFA", async ({ page }) => {
  await enterAs(page, "Paulo");
  await page.goto(`${BASE}/papeis`);
  for (const name of ["Administração", "Gestão", "Colaborador(a)", "Consultoria externa"])
    await expect(page.locator("thead").getByRole("columnheader", { name })).toBeVisible();
  await expect(page.getByText(/exigem verificação em duas etapas/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
});
