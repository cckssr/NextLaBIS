import { expect, it } from "vitest";

import { parseEntityPatch } from "./parseEntityPatch";

it("accepts what the page of the kind can change", () => {
  const object = {
    properties: { NAME: "A", LIST: [1, 2], EMPTY: null },
    before: { NAME: null },
    parents: { add: ["1"], remove: [] },
  };
  expect(parseEntityPatch("OBJECT", object)).toEqual(object);
  expect(parseEntityPatch("SPACE", { description: null })).toEqual({
    description: null,
  });
});

it.each([
  ["SPACE", { properties: { NAME: "A" } }],
  ["OBJECT", { description: "A" }],
  ["OBJECT", { properties: { NAME: { "@type": "as.dto.Any" } } }],
  ["OBJECT", { parents: { add: [1], remove: [] } }],
  ["OBJECT", { parents: ["1"] }],
  ["OBJECT", { spaceId: "B" }],
  ["PROJECT", { description: 1 }],
  ["OBJECT", null],
  ["OBJECT", []],
] as const)("rejects for %s: %j", (kind, body) => {
  expect(parseEntityPatch(kind, body)).toBeNull();
});
