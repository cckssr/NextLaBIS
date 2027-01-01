import { describe, expect, it } from "vitest";

import { diffText } from "./textDiff";

const LONG = "word ".repeat(100);

describe("diffText", () => {
  it("needs no full text for a short one", () => {
    expect(diffText("a b", "a c").full).toBeNull();
    expect(diffText(null, "new")).toEqual({
      excerpt: [{ kind: "same", text: "new" }],
      full: null,
    });
    expect(diffText("old", null).excerpt).toEqual([
      { kind: "removed", text: "old" },
    ]);
  });

  it("shows only what is around a change", () => {
    const { excerpt, full } = diffText(`${LONG}a ${LONG}`, `${LONG}b ${LONG}`);
    expect(excerpt.map(({ kind }) => kind)).toEqual([
      "same",
      "removed",
      "added",
      "same",
    ]);
    expect(excerpt[0].text.startsWith("… word")).toBe(true);
    expect(excerpt[3].text.endsWith("word …")).toBe(true);
    expect(full?.map(({ text }) => text).join("")).toBe(`${LONG}ab ${LONG}`);
  });

  it("cuts a long new text", () => {
    const { excerpt, full } = diffText(null, LONG.repeat(3));
    expect(excerpt[0].text.length).toBeLessThan(700);
    expect(full).not.toBeNull();
    expect(diffText(null, LONG.repeat(100)).full).toBeNull();
  });
});
