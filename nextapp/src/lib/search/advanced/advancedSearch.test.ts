import { describe, expect, it } from "vitest";

import { getSearchPageDataMock } from "../mockProvider";
import {
  EMPTY_SEARCH,
  parseSearchQuery,
  searchHref,
  type SearchQuery,
} from "../searchQuery";

/** Codes of properties without the type, e.g. `[NOTES]`. */
const search = (where: string, patch: Partial<SearchQuery> = {}) =>
  getSearchPageDataMock({
    ...EMPTY_SEARCH,
    kind: "OBJECT",
    sort: { field: "code", descending: false },
    ...patch,
    where: where.replace(/\[(\w+)\]/g, "p.QUANTUM_DOT_SAMPLE.$1"),
  });
const codes = (...args: Parameters<typeof search>) => {
  const { problems, result } = search(...args);
  expect(problems).toEqual([]);
  return result?.rows.map(({ code }) => code);
};
const count = (...args: Parameters<typeof search>) => {
  const { result } = search(...args);
  return result?.counts[result.kind];
};

describe("the address of an advanced search", () => {
  it.each(["", "code is A and [NOTES] is empty", 'name contains "a & b"'])(
    "keeps %j",
    (where) => {
      const query: SearchQuery = {
        ...EMPTY_SEARCH,
        where,
        kind: "DATASET",
        timeZone: where ? "Europe/Berlin" : "UTC",
      };
      const { searchParams } = new URL(searchHref(query), "http://localhost");
      expect(parseSearchQuery(Object.fromEntries(searchParams))).toEqual(query);
    },
  );

  it("is for one kind that has types, without the simple search", () => {
    expect(
      parseSearchQuery({ where: "code is A", q: "a", tag: "b", kind: "space" }),
    ).toEqual({ ...EMPTY_SEARCH, where: "code is A", kind: "OBJECT" });
  });
});

describe("an advanced search", () => {
  it.each([
    ["code is QD_B1_001", ["QD_B1_001"]],
    ["code is qd_b1_001", ["QD_B1_001"]],
    ["code is QD_B1", []],
    ["code starts qd_b1 and code ends 1", ["QD_B1_001"]],
    ["code like QD_B?_001", ["QD_B1_001", "QD_B2_001"]],
    ["code like QD_B?", []],
    ["[PARTICLE_SIZE_NM] > 3.8", ["QD_B1_001"]],
    ["[PARTICLE_SIZE_NM] between 4 and 5", ["QD_B1_001"]],
    ["[PARTICLE_SIZE_NM] in (4.2, 9)", ["QD_B1_001"]],
    ["[SYNTHESIS_DATE] < 2026-02-13", ["QD_B1_001"]],
    ["[SYNTHESIS_DATE] < 2026-02-12", []],
    ["[IS_VALIDATED] is true", ["QD_B1_001"]],
    ["[CORE_MATERIAL] is CDSE", ["QD_B1_001"]],
    ["[PRECURSOR] is PRECURSOR_017", ["QD_B1_001"]],
    // Without a value, or with an empty one
    ["[PHOTOLUMINESCENCE_QY] is not empty", ["QD_B1_001"]],
    ["[PHOTOLUMINESCENCE_QY] < 1", ["QD_B1_001"]],
    ["parent (code is QD_B1_001)", ["QD_HS_002"]],
    ["child () and code starts QD_B", ["QD_B1_001"]],
    [
      "code is QD_B1_002 or code is QD_B1_001 and [IS_VALIDATED] is false",
      ["QD_B1_002"],
    ],
    [
      "code in (QD_B1_001, QD_B1_002) and not ([IS_VALIDATED] is true)",
      ["QD_B1_002"],
    ],
  ])("%s: %j", (where, expected) => {
    expect(codes(where)).toEqual(expected);
  });

  it.each([
    "[SYNTHESIS_DATE] is empty",
    "[PARTICLE_SIZE_NM] > 4",
    "any contains cdse",
    "any word cdse",
    "collection is empty",
    "created last 2 year",
    "code starts Q or [IS_VALIDATED] is true",
    "code starts Q and [IS_VALIDATED] is true",
  ])("%s, or not, finds everything once", (where) => {
    expect((count(where) ?? 0) + (count(`not (${where})`) ?? 0)).toBe(
      count("created > 1900-01-01"),
    );
  });

  it("finds collections and datasets", () => {
    const patch = { kind: "DATASET" } as const;
    expect(
      codes("object (code is QD_LOOSE_001) and code starts 202403", patch),
    ).toEqual(["20240302090000002-6102"]);
    expect(count("collection ()", patch)).toBeGreaterThan(1);
    expect(codes("code is QD_BATCH_001", { kind: "COLLECTION" })).toEqual([
      "QD_BATCH_001",
    ]);
  });

  it("shows the properties that it searches, but not those of others", () => {
    const { columns } = search(
      "[SAMPLE_NAME] is empty and ([SAMPLE_NAME] contains a or [QUALITY_SCORE] > 1 or parent ([IS_VALIDATED] is true))",
    );
    expect(columns.map(({ id }) => id)).toEqual([
      "p.QUANTUM_DOT_SAMPLE.SAMPLE_NAME",
      "p.QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
    ]);
  });

  it("leaves out what is switched off, even with a mistake", () => {
    expect(codes("code is QD_B1_001 and off (p.GONE is 1)")).toEqual([
      "QD_B1_001",
    ]);
    // Not any parent
    expect(search("parent (off (code is A))").result).toBeNull();
  });

  it("shows chosen columns, each property once", () => {
    const { columns, result } = search(
      "code is QD_B1_001 and [QUALITY_SCORE] > 1",
      {
        columns: ["CORE_MATERIAL", "QUALITY_SCORE"].map(
          (code) => `QUANTUM_DOT_SAMPLE.${code}`,
        ),
      },
    );
    expect(columns.map(({ label }) => label)).toHaveLength(2);
    expect(result?.rows[0].values["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"]).toBe(
      "CDSE",
    );
  });

  it("has no result yet without conditions", () => {
    expect(search("")).toMatchObject({ problems: [], result: null });
  });

  it.each([
    ["code is", "Expected a value at the end."],
    ["p.NOWHERE is 1", "There is no field NOWHERE."],
    ["[QUALITY_SCORE] contains 1", "has no comparison “contains”."],
    ["[QUALITY_SCORE] is many", "cannot be compared with “many”."],
    ["[QUALITY_SCORE] between 5 and 2", "cannot be compared with “5, 2”."],
    ["created > 2026-02-30", "cannot be compared with “2026-02-30”."],
    ["created last 0 day", "cannot be compared with “0, day”."],
    ["[CORE_MATERIAL] is GOLD", "cannot be compared with “GOLD”."],
    ['code is ""', "Code"],
    ["type in ()", "Object type needs a value."],
    ["tag is empty", "Tag has no comparison “empty”."],
    ["object (code is A)", "There is no object for these results."],
    ["not (parent (code is A))", "cannot be in “none of these”."],
  ])("finds nothing with a mistake: %s", (where, problem) => {
    const { problems, result } = search(where);
    expect(problems.join(" ")).toContain(problem);
    expect(result).toBeNull();
  });
});
