import { expect, test } from "@playwright/test";

import { MODULE_PATHS, enterAs, expectNoHorizontalScroll } from "./helpers";

test("a área privada exige escolher um perfil de demonstração", async ({ page }) => {
  await page.goto("/app/nuvem-agil/crm");
  await expect(page).toHaveURL(/\/entrar\?next=/);
  await expect(page.getByText("Isto não é um login.")).toBeVisible();
});

test("depois de entrar, volta para a página pedida", async ({ page }) => {
  await page.goto("/app/nuvem-agil/crm");
  await page.getByRole("button", { name: "Entrar como Rafael" }).click();
  await expect(page).toHaveURL(/\/app\/nuvem-agil\/crm$/);
});

test("todos os módulos abrem pela navegação, com a faixa de demonstração", async ({ page }, info) => {
  await enterAs(page, "Rafael");
  await page.getByRole("link", { name: /Nuvem Ágil Software/ }).click();
  await expect(page).toHaveURL(/\/app\/nuvem-agil$/);

  for (const slug of MODULE_PATHS) {
    const path = slug ? `/app/nuvem-agil/${slug}` : "/app/nuvem-agil";
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByText(/Modo demonstração: sem autenticação/)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalScroll(page);
  }

  if (info.project.name === "celular") {
    await page.getByRole("button", { name: "Mais" }).click();
    await page.getByRole("dialog").getByRole("link", { name: /Agentes de IA/ }).click();
    await expect(page).toHaveURL(/\/agentes$/);
  } else if (info.project.name === "desktop") {
    await page.getByRole("navigation", { name: "Módulos" }).getByRole("link", { name: /Carteiras/ }).click();
    await expect(page).toHaveURL(/\/carteiras$/);
  }
});

test("uma organização de que o perfil não é membro responde 404 (ADR-004)", async ({ page }) => {
  await enterAs(page, "Bianca");
  await expect(page.getByRole("link", { name: /Litoral Dados/ })).toHaveCount(0);
  const response = await page.goto("/app/litoral-dados");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
});

test("a administradora troca de organização pelo menu", async ({ page }) => {
  await enterAs(page, "Marina");
  await page.goto("/app/nuvem-agil");
  await page.getByRole("button", { name: "Trocar de organização" }).click();
  await page.getByRole("menuitem", { name: /Litoral Dados/ }).click();
  await expect(page).toHaveURL(/\/app\/litoral-dados$/);
});

test("sair da demonstração apaga a sessão", async ({ page }) => {
  await enterAs(page, "Paulo");
  await page.goto("/app/nuvem-agil");
  await page.getByRole("button", { name: /Menu de Paulo/ }).click();
  await page.getByRole("menuitem", { name: "Sair da demonstração" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/entrar/);
});
