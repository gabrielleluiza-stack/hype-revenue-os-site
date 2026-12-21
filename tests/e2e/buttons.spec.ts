import { expect, test, type Page } from "@playwright/test";

import { MODULE_PATHS, PUBLIC_PAGES, SETTINGS_PATHS, enterAs } from "./helpers";

/**
 * Regra do produto: nenhum botão sem comportamento.
 * Cada botão visível precisa, ao ser clicado, navegar, abrir um diálogo/menu ou mudar a página.
 */
async function checkButtons(page: Page, path: string) {
  await page.goto(path);
  const count = await page.locator("button:visible").count();
  for (let i = 0; i < count; i++) {
    await page.goto(path);
    const button = page.locator("button:visible").nth(i);
    const label = ((await button.getAttribute("aria-label")) ?? (await button.innerText())).trim();
    const before = { url: page.url(), html: await page.locator("body").innerHTML() };
    await button.click();
    await page.waitForTimeout(300);
    const changed =
      page.url() !== before.url ||
      (await page.locator("[role=dialog], [role=menu]").count()) > 0 ||
      (await page.locator("body").innerHTML()) !== before.html;
    expect(changed, `botão "${label}" em ${path} não fez nada`).toBe(true);
  }
}

test("botões das páginas públicas têm comportamento", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of PUBLIC_PAGES) await checkButtons(page, path);
});

test("botões da área privada têm comportamento", async ({ page }) => {
  test.setTimeout(120_000);
  await enterAs(page, "Rafael");
  // Minhas tarefas tem “Concluir”, que grava: os botões dela são conferidos nos testes de escrita (writes.spec.ts).
  for (const slug of [...MODULE_PATHS.filter((s) => s !== "tarefas"), ...SETTINGS_PATHS])
    await checkButtons(page, slug ? `/app/nuvem-agil/${slug}` : "/app/nuvem-agil");
});
