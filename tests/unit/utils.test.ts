import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("resolve conflitos de classes do Tailwind", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("ignora valores falsos", () => {
    const hidden = false;
    expect(cn("a", hidden && "b", undefined, "c")).toBe("a c");
  });
});
