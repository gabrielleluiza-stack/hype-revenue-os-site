import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : undefined,
  },
  projects: [
    // Leitura nos três tamanhos de tela; os testes que escrevem ficam de fora para não interferir.
    { name: "desktop", testIgnore: /writes\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "tablet", testIgnore: /writes\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 } } },
    { name: "celular", testIgnore: /writes\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    // Escritas: uma vez, em sequência, depois de toda a leitura.
    { name: "escritas", testMatch: /writes\.spec\.ts/, fullyParallel: false, dependencies: ["desktop", "tablet", "celular"], use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // Dados de demonstração próprios dos testes, apagados a cada início: não mexe nos dados de quem usa o app.
    command: `npm run demo:reset && npm run dev -- --port ${PORT}`,
    env: { DEMO_DATA_DIR: ".demo-data/e2e" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
