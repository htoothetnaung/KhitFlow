import { describe, expect, it } from "vitest";
import { translations } from "./translations";

describe("bilingual translations parity", () => {
  it("has identical keys for English and Myanmar", () => {
    expect(Object.keys(translations.my).sort()).toEqual(Object.keys(translations.en).sort());
  });
});
