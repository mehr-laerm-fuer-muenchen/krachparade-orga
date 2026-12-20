import { describe, expect, it } from "vitest";
import { EDITION_NAME_MAX, editionNameInput } from "./edition-name";

describe("editionNameInput", () => {
  it("trims and keeps the name", () => {
    expect(editionNameInput.parse("  Clubnacht  ")).toBe("Clubnacht");
  });

  it("refuses empty, too long and missing names", () => {
    expect(editionNameInput.safeParse("   ").success).toBe(false);
    expect(editionNameInput.safeParse("x".repeat(EDITION_NAME_MAX)).success).toBe(true);
    expect(editionNameInput.safeParse("x".repeat(EDITION_NAME_MAX + 1)).success).toBe(false);
    expect(editionNameInput.safeParse(null).success).toBe(false);
  });
});
