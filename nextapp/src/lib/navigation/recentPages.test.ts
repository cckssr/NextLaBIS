import { describe, expect, it } from "vitest";

import type { EntityPageId } from "@/lib/utils/entityHref";
import { addRecentPage, parseRecentPages } from "./recentPages";

const page = (id: string): EntityPageId => ({ kind: "OBJECT", id });

describe("recent pages", () => {
  it("reads hrefs and leaves out everything else", () => {
    expect(
      parseRecentPages('["/object/1", 2, "/dashboard", "/space/LAB"]'),
    ).toEqual([page("1"), { kind: "SPACE", id: "LAB" }]);
    for (const json of [null, "", "{", "{}", "3"]) {
      expect(parseRecentPages(json)).toEqual([]);
    }
  });

  it("puts a page first and lists it once", () => {
    expect(addRecentPage([page("1"), page("2")], page("2"))).toEqual([
      page("2"),
      page("1"),
    ]);
  });

  it("forgets the oldest pages", () => {
    const pages = Array.from({ length: 30 }, (_, i) => page(String(i)));
    const result = addRecentPage(pages, page("new"));
    expect(result).toHaveLength(12);
    expect(result[0]).toEqual(page("new"));
  });
});
