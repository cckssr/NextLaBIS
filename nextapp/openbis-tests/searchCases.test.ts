import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import {
  callOpenbis,
  callPublic,
  type OpenbisSession,
} from "@/lib/openbis/rpc";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import type { SearchResultPage } from "@/lib/search/model";
import { EMPTY_SEARCH, type SearchQuery } from "@/lib/search/searchQuery";
import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";
import { categoryOf, connect, server } from "./connection";
import {
  createSearchData,
  type SearchData,
  type TestObject,
} from "./searchData";
import { mayWrite } from "./testSpace";

/**
 * Searches in objects whose values are known, so that also what must not be
 * found is tested. Every text has the word `KEY`, which nothing else on the
 * server has. It differs in each run and has no digits, so that a number does
 * not find it.
 */
const KEY = `zqx${Date.now()
  .toString()
  .replace(/\d/g, (digit) => "ghjklnpqvz"[Number(digit)])}`;

const OBJECTS: TestObject[] = [
  { code: "PLAIN", values: { TEXT: `${KEY} spectrometer calibration` } },
  { code: "UMLAUT", values: { TEXT: `${KEY} Größe 5 µm Ångström` } },
  { code: "PERCENT", values: { TEXT: `${KEY} max% done` } },
  { code: "WILDCARD", values: { TEXT: `${KEY} what? st*r` } },
  { code: "WILDCARD_NOT", values: { TEXT: `${KEY} whatX stXr` } },
  { code: "UNDERSCORE", values: { TEXT: `${KEY} run_7b` } },
  { code: "UNDERSCORE_NOT", values: { TEXT: `${KEY} runX7b` } },
  { code: "BACKSLASH", values: { TEXT: `${KEY} C:\\data\\run7` } },
  { code: "QUOTES", values: { TEXT: `${KEY} it's the "best" one` } },
  {
    code: "SIGNS",
    values: { TEXT: `${KEY} x&y a|b (core) [shell] {layer} #1 <f>` },
  },
  { code: "JAPANESE", values: { TEXT: `${KEY} 日本語テスト` } },
  { code: "EMOJI", values: { TEXT: `${KEY} flask🧪red` } },
  { code: "LINES", values: { NOTE: `${KEY} first line\nsecond line` } },
  { code: "LONG", values: { NOTE: `${"filler ".repeat(3000)}${KEY} endword` } },
  { code: "NUMBERS", values: { TEXT: KEY, COUNT: "8675309", VALUE: "2.75" } },
  {
    code: "NEGATIVE",
    values: { TEXT: KEY, COUNT: "-7418529", VALUE: "-98.25" },
  },
  {
    code: "DATES",
    values: { TEXT: KEY, DAY: "2031-02-03", TIME: "2031-04-05 06:07:08 +0000" },
  },
  { code: "TERM", values: { TEXT: KEY, TERM: "T_TWO" } },
  { code: "LINKED", values: { TEXT: "nothing else" } },
  { code: "LINK", values: { TEXT: KEY, LINK: "LINKED" } },
  { code: "LOOSE", values: { TEXT: `${KEY} homeless` }, isLoose: true },
  { code: "TWO_VALUES", values: { TEXT: `${KEY} apple`, NOTE: "banana" } },
  { code: "EMPTY", values: {} },
];

let session: OpenbisSession;
let data: SearchData;

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  data = await createSearchData(session, OBJECTS);
});
afterAll(async () => {
  await data?.remove();
  if (session) await callOpenbis(session, "logout");
});

const quickSearch = async (text: string) =>
  (await searchAllKinds(session, text)).hits;
const searchPage = (patch: Partial<SearchQuery>) =>
  fetchSearchPage(session, { ...EMPTY_SEARCH, kind: "OBJECT", ...patch });
const codesOf = ({ rows }: Pick<SearchResultPage, "rows">) =>
  rows.map(({ code }) => code).toSorted();

describe.runIf(mayWrite)("searches in known objects", () => {
  /** Both searches find the same as soon as there are several words. */
  it.concurrent.for<[text: string, codes: string[]]>([
    // Words
    ["spectrometer", ["PLAIN"]],
    ["SPECTROmeter", ["PLAIN"]],
    ["calibration spectrometer", ["PLAIN"]],
    ["spectro calib", ["PLAIN"]],
    ["pectromete", ["PLAIN"]],
    ["spectrometer missing", []],
    ["spectrometer spectrometer", ["PLAIN"]],
    ["  spectrometer\t\n ", ["PLAIN"]],
    // In two values of the same object, but not of two objects
    ["apple banana", ["TWO_VALUES"]],
    ["apple endword", []],
    // Other alphabets
    ["größe", ["UMLAUT"]],
    ["GRÖSSE", []],
    ["ångström", ["UMLAUT"]],
    ["µm", ["UMLAUT"]],
    ["日本語", ["JAPANESE"]],
    ["flask", ["EMOJI"]],
    // Signs with a meaning in SQL, in searches of openBIS, or in the text search
    ["max%", ["PERCENT"]],
    ["ma%d", []],
    ["what?", ["WILDCARD", "WILDCARD_NOT"]],
    ["st*r", ["WILDCARD"]],
    ["run_7b", ["UNDERSCORE"]],
    ["it's", ["QUOTES"]],
    ['"best"', ["QUOTES"]],
    ["x&y", ["SIGNS"]],
    ["a|b", ["SIGNS"]],
    ["(core) [shell] {layer}", ["SIGNS"]],
    ["C:\\data\\run7", ["BACKSLASH"]],
    // Lines, and long texts
    ["first second", ["LINES"]],
    ["endword", ["LONG"]],
    // Other data types
    ["8675309", ["NUMBERS"]],
    ["2.75", ["NUMBERS"]],
    ["-7418529", ["NEGATIVE"]],
    ["-98.25", ["NEGATIVE"]],
    ["2031-02-03", ["DATES"]],
    ["T_TWO", ["TERM"]],
    ["zinc oxide", ["TERM"]],
    ["homeless", ["LOOSE"]],
    // Codes, any part of them
    ["ildcard_no", ["WILDCARD_NOT"]],
  ])("%j finds %j", async ([text, codes]) => {
    const query = `${KEY} ${text}`;
    const page = await searchPage({ text: query });
    expect(codesOf(page)).toEqual(codes);
    expect(page.counts.OBJECT).toBe(codes.length);
    const found = (await quickSearch(query)).map(({ code }) => code);
    expect(found.toSorted()).toEqual(codes);
  });

  it("finds a single word", async () => {
    const quick = async (text: string) =>
      (await quickSearch(text)).map(({ code }) => code);
    // The start of a word, but only the search page finds any other part.
    expect(await quick(`${KEY}`)).toHaveLength(8);
    expect(await quick(KEY.slice(0, -1))).toHaveLength(8);
    expect(await quick(KEY.slice(1))).toEqual([]);
    expect(codesOf(await searchPage({ text: KEY.slice(1) }))).toHaveLength(
      OBJECTS.length - 2,
    );
    // Any part of a code.
    expect(await quick("ILDCARD_NO")).toEqual(["WILDCARD_NOT"]);
  });

  it("finds an object by what it links to", async () => {
    // Its permId in every version; openBIS 7 also finds its values.
    const { rows } = await searchPage({ text: data.ids.LINKED });
    expect(codesOf({ rows })).toContain("LINKED");
  });

  it("says in which value the words are", async () => {
    const match = async (text: string) =>
      (await searchPage({ text: `${KEY} ${text}` })).rows[0]?.match;
    expect(await match("calibration")).toEqual({
      label: "Label TEXT",
      text: `${KEY} spectrometer calibration`,
    });
    expect(await match("second")).toMatchObject({ label: "Label NOTE" });
    // The part of a long value with the word.
    const long = await match("endword");
    expect(long).toMatchObject({ text: expect.stringContaining("endword") });
    expect((long as { text: string }).text.length).toBeLessThan(200);
  });

  it("finds an object by its ids", async () => {
    const identifier = `/${data.space.code}/PROJECT/PLAIN`;
    for (const text of [data.ids.PLAIN, identifier, identifier.toLowerCase()]) {
      expect((await quickSearch(text))[0], text).toMatchObject({
        code: "PLAIN",
        permId: data.ids.PLAIN,
      });
      expect(codesOf(await searchPage({ text })), text).toContain("PLAIN");
    }
  });

  it("finds everything in a space, a project, and a collection", async () => {
    const { code } = data.space;
    const all = OBJECTS.map((object) => object.code).toSorted();
    for (const text of [code, `/${code}`, `/${code}/PROJECT`]) {
      const { counts } = await searchPage({ text });
      expect(counts.OBJECT, text).toBe(all.length);
      expect(counts.COLLECTION, text).toBe(1);
    }
    const inCollection = await searchPage({ text: `${KEY} collection` });
    expect(inCollection.rows.map((row) => row.code)).not.toContain("LOOSE");
    expect((await searchPage({ text: code })).counts).toMatchObject({
      SPACE: 1,
      // Only a path finds what is in a space.
      PROJECT: 0,
    });
    expect((await searchPage({ text: `/${code}` })).counts.PROJECT).toBe(1);
  });

  it("sorts, also with equal types", async () => {
    const codes = async (sort: SearchQuery["sort"]) =>
      (await searchPage({ text: data.space.code, sort })).rows.map(
        ({ code }) => code,
      );
    const created = OBJECTS.map(({ code }) => code);
    const byCode = await codes({ field: "code", descending: false });
    expect(byCode.toSorted()).toEqual(created.toSorted());
    expect(await codes({ field: "code", descending: true })).toEqual(
      byCode.toReversed(),
    );
    expect(await codes({ field: "type", descending: false })).toEqual(byCode);
    // Dates have milliseconds, or only seconds.
    const { rows } = await searchPage({
      text: data.space.code,
      sort: { field: "modified", descending: false },
    });
    const times = rows.map((row) => row.modificationDate.getTime());
    expect(times).toEqual(times.toSorted((a, b) => a - b));
  });

  it("has no rows after the last page", async () => {
    const page = await searchPage({ text: KEY, page: 1_000_000 });
    expect(page.rows).toEqual([]);
    expect(page.counts.OBJECT).toBeGreaterThan(0);
  });

  it("shows the first kind with results", async () => {
    const page = await searchPage({ text: `/${data.space.code}`, kind: null });
    expect(page.kind).toBe("OBJECT");
    const empty = await searchPage({ text: `${KEY}none`, kind: null });
    expect(empty).toMatchObject({ kind: "OBJECT", rows: [] });
  });

  it("accepts a text of any length", async () => {
    const words = Array.from({ length: 60 }, (_, i) => `w${i}`).join(" ");
    for (const text of [
      "x".repeat(MAX_SEARCH_LENGTH * 3),
      words,
      "ä".repeat(MAX_SEARCH_LENGTH),
      "'".repeat(MAX_SEARCH_LENGTH),
    ]) {
      const { counts } = await searchPage({ text: `${KEY}none ${text}` });
      expect(Math.max(...Object.values(counts))).toBe(0);
      expect(await quickSearch(`${KEY}none ${text}`)).toEqual([]);
    }
  });

  it("does not find what was deleted", async () => {
    const extra = await createSearchData(session, [
      { code: "GONE", values: { TEXT: `${KEY}gone` } },
    ]);
    expect(codesOf(await searchPage({ text: `${KEY}gone` }))).toEqual(["GONE"]);
    await extra.remove();
    expect(codesOf(await searchPage({ text: `${KEY}gone` }))).toEqual([]);
    expect(await quickSearch(`${KEY}gone`)).toEqual([]);
  });

  it("needs a session", async () => {
    const ended = { ...session, token: `${session.token}x` };
    const query = { ...EMPTY_SEARCH, text: KEY };
    expect(await categoryOf(fetchSearchPage(ended, query))).toBe("session");
    expect(await categoryOf(searchAllKinds(ended, KEY))).toBe("session");
  });

  it("finds nothing for a user without rights", async ({ skip }) => {
    const { OPENBIS_TEST_OTHER_USER: user, OPENBIS_TEST_OTHER_PASSWORD: pass } =
      process.env;
    if (!user || !pass) return skip("OPENBIS_TEST_OTHER_USER is not set");
    const token = await callPublic<string | null>(server, "login", [
      user,
      pass,
    ]);
    if (!token) throw new Error("The other user could not sign in");
    const other = { ...server, token };
    const query = { ...EMPTY_SEARCH, text: KEY };
    const { counts, rows } = await fetchSearchPage(other, query);
    expect(rows).toEqual([]);
    expect(Math.max(...Object.values(counts))).toBe(0);
    expect(await searchAllKinds(other, KEY)).toEqual({
      hits: [],
      hasMore: false,
    });
    await callOpenbis(other, "logout");
  });
});
