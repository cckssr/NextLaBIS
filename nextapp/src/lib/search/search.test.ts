import { describe, expect, it } from "vitest";

import { searchEntitiesMock } from "./mockProvider";
import type { SearchHit } from "./model";
import { addRecentSearch, parseRecentSearches } from "./recentSearches";
import { findMatch, MAX_HITS, rankHits } from "./searchHits";
import { hasTooManyWords, parseSearchWords } from "./searchWords";

describe("parseSearchWords", () => {
  it.for<[string, string[]]>([
    ["  cdse   dots ", ["cdse", "dots"]],
    ['"zinc sulfide",', ["zinc sulfide"]],
    ['a "zinc  sulfide" b', ["a", "zinc sulfide", "b"]],
    ["“zinc sulfide” „in a“ «jar 1»", ["zinc sulfide", "in a", "jar 1"]],
    ['"50 %" "C:\\data"', ["50 %", "C:\\data"]],
    // Not closed yet, inches, and nothing in between
    ['"zinc sulf', ["zinc", "sulf"]],
    ['5" and 6" wafer', ["5", "and", "6", "wafer"]],
    ['"" "?" ab', ["ab"]],
    ["/LAB/QD_B1/", ["/LAB/QD_B1"]],
    ["uv-vis 2.5", ["uv-vis", "2.5"]],
    ["dots dots", ["dots"]],
    ["a", []],
    ["& | ! ( ) :*", []],
    // The full-text search of openBIS fails with a backslash.
    ["a\\b x\u0000y", ["a", "b", "x", "y"]],
    ["\\", []],
    ["x'; DROP TABLE samples; --", ["x", "DROP", "TABLE", "samples"]],
    ["1 2 3 4 5 6 7 8", ["1", "2", "3", "4", "5", "6"]],
  ])("reads %j", ([text, words]) => {
    expect(parseSearchWords(text)).toEqual(words);
  });

  it("says when it leaves out words", () => {
    expect(hasTooManyWords("a b c d e f")).toBe(false);
    expect(hasTooManyWords("a b c d e f F f f")).toBe(true);
  });
});

const hit = (code: string, name: string | null = null) =>
  ({
    kind: "OBJECT",
    permId: `id-${code}`,
    code,
    name,
    typeCode: "SAMPLE",
    place: "/LAB/P",
    match: null,
  }) as SearchHit;

describe("rankHits", () => {
  const codes = (hits: SearchHit[], text: string) =>
    rankHits(hits, text, parseSearchWords(text)).map(({ code }) => code);

  it("puts what is named like the text first", () => {
    const hits = [
      hit("NOTES"),
      hit("OLD_QD_1"),
      hit("QD_1_B"),
      hit("X", "qd_1 again"),
      hit("QD_1"),
    ];
    expect(codes(hits, "qd_1")).toEqual([
      "QD_1",
      "QD_1_B",
      "X",
      "OLD_QD_1",
      "NOTES",
    ]);
  });

  it("knows a permId and an identifier", () => {
    const hits = [hit("A"), hit("B")];
    expect(codes(hits, "id-B")[0]).toBe("B");
    expect(codes(hits, "/lab/p/b")[0]).toBe("B");
    expect(codes(hits, '"id-B"')[0]).toBe("B");
  });

  it("shows an entity once, but a project and a collection with one permId", () => {
    const project = { ...hit("A"), kind: "PROJECT" as const };
    expect(rankHits([hit("A"), hit("A"), project], "a", ["a"])).toHaveLength(2);
  });
});

describe("findMatch", () => {
  const values = [
    { label: "Notes", text: "dots" },
    { label: "Material", text: "CdSe dots" },
  ];

  it("says nothing about what the result shows anyway", () => {
    expect(findMatch(hit("QD", "CdSe"), values, ["cdse", "qd"])).toBeNull();
  });

  it("names the value with the most words", () => {
    expect(findMatch(hit("QD"), values, ["cdse", "dot"])).toEqual(values[1]);
  });

  it("accepts another form of a word", () => {
    const name = { label: "Name", text: "CdSe dot" };
    expect(findMatch(hit("QD", "CdSe dot"), [name], ["dots"])).toBeNull();
    expect(findMatch(hit("QD"), [name], ["dots"])).toEqual(name);
  });

  it("admits that openBIS did not say why", () => {
    expect(findMatch(hit("QD"), [], ["admin"])).toBe("elsewhere");
  });

  it("cuts a long rich text around the word", () => {
    const text = `<p>${"before ".repeat(50)}<b>needle</b> ${"after ".repeat(50)}</p>`;
    const match = findMatch(hit("QD"), [{ label: "Text", text }], ["needle"]);
    expect(match).toMatchObject({
      text: expect.stringMatching(/^…(before ){1,4}needle after .*…$/),
    });
  });
});

describe("searchEntitiesMock", () => {
  const find = (text: string) => searchEntitiesMock(text).hits;

  it("finds the exact code first, in any case", () => {
    expect(find("qd_b1_001")[0]).toMatchObject({
      code: "QD_B1_001",
      match: null,
    });
  });

  it("finds a part of a code, but only the start of other words", () => {
    expect(find("1_001").map(({ code }) => code)).toContain("QD_B1_001");
    expect(find("spectro").length).toBeGreaterThan(0);
    expect(find("argon").length).toBeGreaterThan(0);
    expect(find("rgon")).toEqual([]);
  });

  it("finds any part of several words", () => {
    expect(find("dse eferenc").length).toBeGreaterThan(0);
  });

  it("finds an object by its identifier, also in a collection", () => {
    expect(find("/space_one/qd_char_2024/qd_b1_001")[0]).toMatchObject({
      code: "QD_B1_001",
      match: null,
    });
  });

  it("needs every word and says where it was found", () => {
    const [found] = find("QD_B1_001 washed");
    expect(found.code).toBe("QD_B1_001");
    expect(found.match).toMatchObject({ label: "Preparation notes" });
    expect(find("QD_B1_001 nowhere")).toEqual([]);
  });

  it("finds spaces and projects by their code", () => {
    expect(find("space_one")[0]).toMatchObject({ kind: "SPACE", place: "" });
    expect(find("qd_char_2024")[0]).toMatchObject({
      kind: "PROJECT",
      place: "/SPACE_ONE",
    });
  });

  it("says when there are more", () => {
    const { hits, hasMore } = searchEntitiesMock("qd");
    expect(hits).toHaveLength(MAX_HITS);
    expect(hasMore).toBe(true);
    expect(searchEntitiesMock("qd_b1_001").hasMore).toBe(false);
  });
});

describe("recent searches", () => {
  it("keeps the last five, each once", () => {
    const searches = ["a", "b", "c", "d", "e", " B "].reduce<string[]>(
      addRecentSearch,
      [],
    );
    expect(searches).toEqual(["B", "e", "d", "c", "a"]);
  });

  it("ignores what is not a list of texts", () => {
    expect(parseRecentSearches('["a", 1]')).toEqual(["a"]);
    expect(parseRecentSearches("{")).toEqual([]);
    expect(parseRecentSearches(null)).toEqual([]);
  });
});
