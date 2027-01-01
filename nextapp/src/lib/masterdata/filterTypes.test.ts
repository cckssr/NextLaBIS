import { expect, it } from "vitest";

import { filterTypes, parseTypeScope } from "./filterTypes";

const types = [
  { code: "QUANTUM_DOT", label: "Dot", isInternal: false, usageCount: 2 },
  {
    code: "NAME",
    label: "Name",
    description: "What people call it",
    isInternal: true,
    usageCount: 0,
  },
  { code: "OLD", label: "Old", isInternal: false, usageCount: 0 },
];
const codes = (...args: [string, ("all" | "own" | "unused")?]) =>
  filterTypes(types, ...args).map(({ code }) => code);

it("finds every word in code, label, or description", () => {
  expect(codes("")).toHaveLength(3);
  expect(codes("quantum dot")).toEqual(["QUANTUM_DOT"]);
  expect(codes("PEOPLE name")).toEqual(["NAME"]);
  expect(codes("dot name")).toEqual([]);
});

it("leaves out internal or used types", () => {
  expect(codes("", "own")).toEqual(["QUANTUM_DOT", "OLD"]);
  expect(codes("", "unused")).toEqual(["NAME", "OLD"]);
});

it("reads the scope of an address", () => {
  expect(parseTypeScope("own")).toBe("own");
  expect(parseTypeScope("other")).toBe("all");
  expect(parseTypeScope(null)).toBe("all");
});
