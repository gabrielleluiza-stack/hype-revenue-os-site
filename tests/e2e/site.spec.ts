import { expect, test } from "@playwright/test";

import { PUBLIC_PAGES, expectNoHorizontalScroll } from "./helpers";

for (const path of PUBLIC_PAGES) {
  test(`página pública ${path} abre em português, com título e sem rolagem lateral`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

test("os links de navegação do site levam a páginas existentes", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page.locator("footer a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(5);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
  }
});

test("o formulário de contato valida e prepara a mensagem sem enviar nada ao servidor", async ({ page }) => {
  await page.goto("/contato?plano=Growth");
  await expect(page.getByLabel("O que você precisa")).toHaveValue(/plano Growth/);

  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await expect(page.getByText("Preencha este campo.").first()).toBeVisible();

  await page.getByLabel("Nome").fill("Ana Teste");
  await page.getByLabel("Empresa").fill("Exemplo SaaS");
  await page.getByLabel("E-mail").fill("ana@exemplo.example");
  await page.getByLabel("WhatsApp").fill("(47) 99999-0000");
  await page.getByLabel("Cargo").fill("CEO");
  await page.getByRole("button", { name: "Revisar e enviar" }).click();

  const whatsapp = page.getByRole("link", { name: "Enviar pelo WhatsApp" });
  await expect(whatsapp).toHaveAttribute("href", /wa\.me\/5547920034360\?text=.*Exemplo%20SaaS/);
  await expect(page.getByRole("link", { name: "Enviar por e-mail" })).toHaveAttribute("href", /^mailto:/);
});
