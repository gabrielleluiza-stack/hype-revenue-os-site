import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "hype-demo-"));

describe("armazenamento de demonstração", () => {
  beforeAll(() => {
    process.env.DEMO_DATA_DIR = dir;
  });
  afterAll(() => {
    delete process.env.DEMO_DATA_DIR;
    rmSync(dir, { recursive: true, force: true });
  });

  it("começa nos dados iniciais, grava em arquivo e reinicia", async () => {
    const { readDemoDb, writeDemoDb, resetDemoDb, demoStoreInfo } = await import("@/demo/store");
    const initial = readDemoDb().org_people.length;
    expect(demoStoreInfo().savedAt).toBeNull();

    writeDemoDb((db) => db.org_people.pop());
    expect(readDemoDb().org_people).toHaveLength(initial - 1);
    expect(existsSync(join(dir, "db.json"))).toBe(true);

    resetDemoDb();
    expect(readDemoDb().org_people).toHaveLength(initial);
  });

  it("uma escrita que falha não grava nada", async () => {
    const { readDemoDb, writeDemoDb } = await import("@/demo/store");
    const before = readDemoDb().org_people.length;
    expect(() =>
      writeDemoDb((db) => {
        db.org_people.length = 0;
        throw new Error("falhou no meio");
      }),
    ).toThrow("falhou no meio");
    expect(readDemoDb().org_people).toHaveLength(before);
  });
});
