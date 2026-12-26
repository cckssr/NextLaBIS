import { describe, expect, it } from "vitest";

import { normalizeEntityCode, validateEntityCode } from "./entityCode";

describe("entity codes", () => {
  it("are uppercase without spaces around them", () => {
    expect(normalizeEntityCode(" xrd-12 ")).toBe("XRD-12");
  });

  it.each(["", "XRD_12", "A.1-B"])("accepts %j", (code) => {
    expect(validateEntityCode(code)).toBeNull();
  });

  it.each(["XRD 12", "PRÜFUNG", "A/B", "A:B"])("rejects %j", (code) => {
    expect(validateEntityCode(code)).not.toBeNull();
  });
});
