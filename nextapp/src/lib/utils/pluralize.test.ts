import { describe, expect, it } from "vitest";

import { formatCount } from "./pluralize";

describe("formatCount", () => {
  it("uses the singular for exactly one", () => {
    expect(formatCount(1, "project")).toBe("1 project");
  });

  it("uses the plural for zero and for more than one", () => {
    expect(formatCount(0, "project")).toBe("0 projects");
    expect(formatCount(2, "collection")).toBe("2 collections");
  });

  it("accepts an irregular plural", () => {
    expect(formatCount(1, "entry", "entries")).toBe("1 entry");
    expect(formatCount(3, "entry", "entries")).toBe("3 entries");
  });
});
