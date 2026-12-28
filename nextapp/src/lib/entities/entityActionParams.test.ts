import { describe, expect, it } from "vitest";

import {
  parseFreezeFlags,
  parsePlace,
  parseReason,
  parseTagPatch,
} from "./entityActionParams";

describe("parseFreezeFlags", () => {
  it("accepts the flags of the kind, also none", () => {
    expect(parseFreezeFlags("OBJECT", ["frozenForParents"])).toEqual([
      "frozenForParents",
    ]);
    expect(parseFreezeFlags("OBJECT", [])).toEqual([]);
  });

  it.each([null, "frozenForParents", [1], ["frozenForProjects"], ["frozen"]])(
    "refuses %j",
    (body) => expect(parseFreezeFlags("OBJECT", body)).toBeNull(),
  );
});

describe("parseTagPatch", () => {
  it("accepts tags to add and remove", () => {
    const patch = { add: ["new"], remove: ["old"] };
    expect(parseTagPatch(patch)).toEqual(patch);
  });

  it.each([null, [], { add: ["new"] }, { add: ["two words"], remove: [] }])(
    "refuses %j",
    (body) => expect(parseTagPatch(body)).toBeNull(),
  );
});

describe("parsePlace", () => {
  it("accepts only what entities of the kind can be in", () => {
    const place = { kind: "COLLECTION", permId: "1-1" };
    expect(parsePlace("OBJECT", place)).toEqual(place);
    expect(parsePlace("COLLECTION", place)).toBeNull();
    expect(parsePlace("PROJECT", { ...place, kind: "SPACE" })).not.toBeNull();
  });

  it.each([null, "1-1", { kind: "PROJECT" }, { kind: "PROJECT", permId: "" }])(
    "refuses %j",
    (body) => expect(parsePlace("OBJECT", body)).toBeNull(),
  );
});

it("needs a reason with text", () => {
  expect(parseReason(" Old ")).toBe("Old");
  for (const body of [null, "  ", 1]) expect(parseReason(body)).toBeNull();
});
