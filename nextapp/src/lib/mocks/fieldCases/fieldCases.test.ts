import { describe, expect, it } from "vitest";

import { mockObjectTypes } from "../objectTypes/mockObjectTypes";
import type { PropertyFieldCase } from "./fieldCase";

// Importing a case file runs `fieldCase`, which throws for a missing
// property or object.
const modules = import.meta.glob<Record<string, unknown>>("./*Cases.ts", {
  eager: true,
});

const cases = Object.entries(modules).flatMap(([file, exports]) =>
  Object.entries(exports).flatMap(([name, group]) =>
    Object.entries(group as Record<string, PropertyFieldCase>).map(
      ([caseName, fieldCase]) =>
        [`${file} ${name}.${caseName}`, fieldCase] as const,
    ),
  ),
);

describe("field cases", () => {
  it("exist", () => {
    expect(cases.length).toBeGreaterThan(100);
  });

  it.each(cases)("%s uses an assignment of its object type", (_, fieldCase) => {
    const type = mockObjectTypes.find((t) => t.code === fieldCase.objectType);
    expect(type?.assignments).toContain(fieldCase.assignment);
  });
});
