import { describe, expect, it } from "vitest";

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref, newEntityHref, parseEntityHref } from "./entityHref";

describe("parseEntityHref", () => {
  it("reads what entityHref writes", () => {
    const kinds: OpenbisEntityKind[] = [
      "SPACE",
      "PROJECT",
      "COLLECTION",
      "OBJECT",
      "DATASET",
    ];
    for (const kind of kinds) {
      for (const id of ["20240812152800003-5030", "A/B ü"]) {
        expect(parseEntityHref(entityHref(kind, id))).toEqual({ kind, id });
      }
    }
  });

  it("knows no entity on other pages", () => {
    for (const path of ["/", "/dashboard", "/object", "/object/%E0%A4%A"]) {
      expect(parseEntityHref(path)).toBeNull();
    }
  });
});

describe("newEntityHref", () => {
  it("contains only what is known", () => {
    expect(newEntityHref("PROJECT")).toBe("/create/project");
    expect(
      newEntityHref("COLLECTION", { typeCode: "COLLECTION", placeId: "1-1" }),
    ).toBe("/create/collection?type=COLLECTION&in=1-1");
    expect(newEntityHref("OBJECT", { parentId: "2-2", placeId: "1-1" })).toBe(
      "/create/object?parent=2-2&in=1-1",
    );
  });
});
