import { describe, expect, it } from "vitest";

import {
  parseFreezeScope,
  parsePlace,
  parseReason,
  parseTagPatch,
} from "./entityActionParams";

describe("parseFreezeScope", () => {
  it("accepts the flags of the kind, also none", () => {
    expect(parseFreezeScope("OBJECT", ["frozenForParents"])).toEqual([
      "frozenForParents",
    ]);
    expect(parseFreezeScope("OBJECT", [])).toEqual([]);
  });

  it("accepts only the files of objects and collections", () => {
    expect(parseFreezeScope("OBJECT", "FILES")).toBe("FILES");
    expect(parseFreezeScope("COLLECTION", "FILES")).toBe("FILES");
    expect(parseFreezeScope("PROJECT", "FILES")).toBeNull();
    expect(parseFreezeScope("DATASET", "FILES")).toBeNull();
  });

  it.each([null, "frozenForParents", [1], ["frozenForProjects"], ["frozen"]])(
    "refuses %j",
    (body) => expect(parseFreezeScope("OBJECT", body)).toBeNull(),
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
