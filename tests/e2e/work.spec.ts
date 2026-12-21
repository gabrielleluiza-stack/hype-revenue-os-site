import { expect, test } from "@playwright/test";

import { enterAs, expectNoHorizontalScroll } from "./helpers";

const ISSUES = "/app/nuvem-agil/execucao/issues";
const TAREFAS = "/app/nuvem-agil/tarefas";

test("HU-EXE-08: a colaboradora vê as issues da própria equipe com o top 3 primeiro", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(ISSUES);
  await expect(page.getByRole("heading", { name: /Pré-vendas/ }).first()).toBeVisible();
  await expect(page.getByText("top 3 com 3 de 3 posições ocupadas")).toBeVisible();
  await expect(page.getByLabel("Posição no top 3 de Leads de evento chegam sem cargo e sem tamanho da empresa")).toHaveValue("1");
  // RN-EXE-033: issue semanal antiga sinalizada.
  await expect(page.getByText("Aberta há mais de 30 dias").first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("issue de outra equipe fora do escopo responde 404", async ({ browser }) => {
  const admin = await browser.newPage();
  await enterAs(admin, "Marina");
  await admin.goto(ISSUES);
  await admin.getByRole("link", { name: "Plataforma" }).click();
  await admin.getByRole("link", { name: "Tempo de build passou de 20 minutos" }).click();
  await expect(admin.getByRole("heading", { name: "Tempo de build passou de 20 minutos" })).toBeVisible();
  const url = admin.url();
  await admin.close();

  const page = await browser.newPage();
  await enterAs(page, "Bianca");
  const response = await page.goto(url);
  expect(response?.status()).toBe(404);
  await page.close();
});

test("tela 7, HU-EXE-12: Minhas tarefas separa vencidas, hoje, semana e depois", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(TAREFAS);
  await expect(page.getByRole("heading", { name: "Minhas tarefas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Vencidas/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Hoje/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pedir ao time de eventos a planilha completa dos leads" })).toBeVisible();
  await expect(page.getByText(/^Venceu /).first()).toBeVisible();
  await expect(page.getByText("Depende de: Pedir ao time de eventos a planilha completa dos leads")).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Filtro por origem.
  await page.getByRole("link", { name: "Issue", exact: true }).click();
  await expect(page).toHaveURL(/origem=issue/);
  await expect(page.getByRole("link", { name: "Ligar para os 15 leads aceitos ontem" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Pedir ao time de eventos a planilha completa dos leads" })).toBeVisible();
});

test("tela 7: pelo teclado, o título da tarefa leva ao botão Concluir da mesma linha", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(TAREFAS);
  await page.getByRole("link", { name: "Ligar para os 15 leads aceitos ontem" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Concluir “Ligar para os 15 leads aceitos ontem”" })).toBeFocused();
});

test("RN-EXE-051: concluir uma tarefa com dependência aberta mostra o motivo", async ({ page }) => {
  await enterAs(page, "Bianca");
  await page.goto(TAREFAS);
  await page.getByRole("button", { name: "Concluir “Enriquecer os 40 leads do evento com cargo e porte”" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "RN-EXE-051" })).toContainText("Pedir ao time de eventos a planilha completa dos leads");
});

test("RN-EXE-033: o planejamento lista as issues semanais antigas", async ({ page }) => {
  await enterAs(page, "Rafael");
  await page.goto("/app/nuvem-agil/execucao/planejamento");
  const section = page.getByRole("region", { name: "Issues semanais com mais de 30 dias" });
  await expect(section.getByRole("link", { name: "Ferramenta de discagem cai em chamadas longas" })).toBeVisible();
  await expect(section.getByRole("button", { name: "Mover “Ferramenta de discagem cai em chamadas longas” para a lista trimestral" })).toBeVisible();
});
