import { describe, expect, it } from "vitest";

import { getSearchPageMock, searchEntitiesMock } from "./mockProvider";
import {
  EMPTY_SEARCH,
  parseSearchQuery,
  searchHref,
  type SearchQuery,
} from "./searchQuery";
import { SEARCH_TIPS } from "./searchTips";

const paramsOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://localhost").searchParams);

describe("the address of a search", () => {
  it.each<Partial<SearchQuery>>([
    {},
    { text: "cdse & dots #1" },
    { text: "qd", kind: "DATASET", page: 3 },
    { text: "qd", columns: ["A.B", "$NAME"] },
    { text: "qd", sort: { field: "code", descending: false } },
    { text: "qd", sort: { field: "modified", descending: false } },
    { text: "qd", sort: { field: "type", descending: true } },
  ])("keeps %j", (patch) => {
    const query = { ...EMPTY_SEARCH, ...patch };
    expect(parseSearchQuery(paramsOf(searchHref(query)))).toEqual(query);
  });

  it("is short without choices", () => {
    expect(searchHref({})).toBe("/search");
    expect(searchHref({ text: " cdse " })).toBe("/search?q=cdse");
  });

  it("ignores what makes no sense", () => {
    expect(
      parseSearchQuery({
        q: ["cdse", "x"],
        kind: "sample",
        sort: "-name; DROP TABLE x",
        page: "-1",
      }),
    ).toEqual({ ...EMPTY_SEARCH, text: "cdse" });
    // More rows than openBIS can count
    expect(parseSearchQuery({ page: String(2 ** 31) }).page).toBe(1);
  });
});

describe("the search page", () => {
  const search = (patch: Partial<SearchQuery>) =>
    getSearchPageMock({ ...EMPTY_SEARCH, ...patch });

  it("has everything that the quick search finds", () => {
    for (const text of ["cdse dots", "spectro", "QD_B1_001", "uv-vis"])
      for (const hit of searchEntitiesMock(text).hits) {
        const { rows } = search({ text, kind: hit.kind });
        expect(rows.map(({ permId }) => permId)).toContain(hit.permId);
      }
  });

  it("finds any part of a word in a value", () => {
    expect(searchEntitiesMock("pectromete").hits).toHaveLength(2);
    expect(search({ text: "leate" }).counts.OBJECT).toBeGreaterThan(0);
  });

  it("shows the first kind with results", () => {
    const { kind, counts, rows } = search({ text: "TEACH_LABS" });
    expect(counts.OBJECT).toBe(0);
    expect(rows[0].kind).toBe(kind);
  });

  it("has pages without gaps", () => {
    const all = [1, 2, 3, 4, 5, 6, 7].flatMap(
      (page) => search({ text: "qd", kind: "OBJECT", page }).rows,
    );
    const { counts } = search({ text: "qd" });
    expect(new Set(all.map(({ permId }) => permId)).size).toBe(counts.OBJECT);
  });

  it.each(SEARCH_TIPS)(
    "finds something with the tip $example",
    ({ example }) => {
      const { counts } = search({ text: example });
      expect(Math.max(...Object.values(counts))).toBeGreaterThan(0);
    },
  );
});
