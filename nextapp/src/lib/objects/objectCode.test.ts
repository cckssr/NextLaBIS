import { describe, expect, it } from "vitest";

import { normalizeObjectCode, validateObjectCode } from "./objectCode";

describe("object codes", () => {
  it("are uppercase without spaces around them", () => {
    expect(normalizeObjectCode(" xrd-12 ")).toBe("XRD-12");
  });

  it.each(["", "XRD_12", "A.1-B"])("accepts %j", (code) => {
    expect(validateObjectCode(code)).toBeNull();
  });

  it.each(["XRD 12", "PRÜFUNG", "A/B", "A:B"])("rejects %j", (code) => {
    expect(validateObjectCode(code)).not.toBeNull();
  });
});
