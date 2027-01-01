import { describe, expect, it } from "vitest";

import { toDraftKey, type DraftTarget } from "./draftKey";

const target: DraftTarget = {
  instance: "https://openbis.example.org",
  userId: "john.doe",
  kind: "OBJECT",
  id: { permId: "20240115093015001-5001" },
};

describe("toDraftKey", () => {
  it("is stable for the same target", () => {
    expect(toDraftKey({ ...target })).toBe(toDraftKey(target));
  });

  it("separates servers, users, kinds and entities", () => {
    const keys = [
      target,
      { ...target, instance: "https://test.example.org" },
      { ...target, userId: "jane.doe" },
      { ...target, kind: "DATASET" as const },
      { ...target, id: { permId: "1" } },
      { ...target, id: { draftId: "1" } },
    ].map(toDraftKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
