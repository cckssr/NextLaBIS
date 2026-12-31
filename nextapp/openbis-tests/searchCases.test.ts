import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { fetchAdvancedSearch } from "@/lib/openbis/fetchAdvancedSearch";
import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import {
  callOpenbis,
  dto,
  callPublic,
  type OpenbisSession,
} from "@/lib/openbis/rpc";
import { fetchFilterChoices } from "@/lib/openbis/fetchFilterChoices";
import {
  fetchKindProperties,
  fetchSearchOptions,
} from "@/lib/openbis/fetchSearchOptions";
import { sendTagPatch } from "@/lib/openbis/sendTagPatch";
import { ADVANCED_EXAMPLES } from "@/lib/search/advanced/examples";
import {
  getFilterFields,
  narrowPlaces,
  resolveFilters,
} from "@/lib/search/searchFilters";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import { CHOICE_SOURCES, type SearchResultPage } from "@/lib/search/model";
import {
  EMPTY_SEARCH,
  type SearchFilter,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";
import { categoryOf, connect, server, userId } from "./connection";
import {
  createSearchData,
  DATA_TYPES,
  type SearchData,
  type TestObject,
  type TestProperty,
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
  {
    code: "NUMBERS",
    values: { TEXT: KEY, COUNT: "8675309", VALUE: "2.75", FLAG: "true" },
  },
  {
    code: "NEGATIVE",
    values: { TEXT: KEY, COUNT: "-7418529", VALUE: "-98.25", FLAG: "false" },
  },
  {
    code: "DATES",
    values: { TEXT: KEY, DAY: "2031-02-03", TIME: "2031-04-05 06:07:08 +0000" },
  },
  // The last seconds of a day in UTC
  { code: "LATE", values: { TIME: "2031-04-06 23:59:59 +0000" } },
  { code: "TERM", values: { TEXT: KEY, TERM: "T_TWO" } },
  { code: "LINKED", values: { TEXT: "nothing else" } },
  { code: "LINK", values: { TEXT: KEY, LINK: "LINKED" } },
  { code: "LOOSE", values: { TEXT: `${KEY} homeless` }, isLoose: true },
  { code: "TWO_VALUES", values: { TEXT: `${KEY} apple`, NOTE: "banana" } },
  { code: "EMPTY", values: {} },
  { code: "KID_A", values: {}, parents: ["NUMBERS", "TERM"] },
  { code: "KID_B", values: {}, parents: ["NEGATIVE", "TERM"] },
  { code: "GRANDKID", values: {}, parents: ["KID_A"] },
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
    // In quotes, exactly this text
    ['"spectrometer calibration"', ["PLAIN"]],
    ['"calibration spectrometer"', []],
    ['"trometer calib"', ["PLAIN"]],
    ['"max% done"', ["PERCENT"]],
    ['"what?"', ["WILDCARD"]],
    ['"data\\run7"', ["BACKSLASH"]],
    // openBIS finds the label of a term only by its words.
    ['"zinc oxide"', []],
    ['"the of"', []],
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
      OBJECTS.filter(({ values }) => JSON.stringify(values).includes(KEY))
        .length,
    );
    const exact = `"${KEY} what?"`;
    expect(await quick(exact)).toEqual(["WILDCARD"]);
    expect(codesOf(await searchPage({ text: exact }))).toEqual(["WILDCARD"]);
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

  describe("as an advanced search", () => {
    const ALL = OBJECTS.map(({ code }) => code);
    const without = (...codes: string[]) =>
      ALL.filter((code) => !codes.includes(code)).toSorted();

    /** `[COUNT]` in a text stands for the code of the test property. */
    async function advanced(where: string, patch: Partial<SearchQuery> = {}) {
      const { result, problems } = await fetchAdvancedSearch(session, {
        ...EMPTY_SEARCH,
        kind: "OBJECT",
        ...patch,
        where: where.replace(
          /\[([A-Z]+)\]/g,
          (_, property: TestProperty) => `p.${data.propertyCode(property)}`,
        ),
      });
      expect(problems).toEqual([]);
      return result ?? { kind: "OBJECT", counts: {}, rows: [] };
    }
    /** Only among the test objects. */
    const find = async (where: string) => {
      const page = await advanced(`type is ${data.typeCode} and (${where})`);
      expect(page.counts.OBJECT).toBe(page.rows.length);
      return codesOf(page);
    };

    it.concurrent.for<[where: string, codes: string[]]>([
      // Each operator of a text
      ["[NOTE] is banana", ["TWO_VALUES"]],
      ["[NOTE] is banan", []],
      ["[NOTE] is BANANA", []],
      ["[NOTE] in (apple, banana)", ["TWO_VALUES"]],
      ["[NOTE] contains NAN", ["TWO_VALUES"]],
      ["[NOTE] starts BAN", ["TWO_VALUES"]],
      ["[NOTE] starts anana", []],
      ["[NOTE] ends ANA", ["TWO_VALUES"]],
      ["[NOTE] ends banan", []],
      ["[NOTE] like b*n?", ["TWO_VALUES"]],
      ["[NOTE] like b*n", []],
      ["[TEXT] word calibration", ["PLAIN"]],
      ["[TEXT] word spectro", []],
      // Also other forms of an English word
      ["[TEXT] word calibrations", ["PLAIN"]],
      ['[TEXT] word "calibration spectrometer"', ["PLAIN"]],
      ['[TEXT] word "calibration nowhere"', []],
      // Signs stand for themselves, except for "like".
      [`[TEXT] is "${KEY} what? st*r"`, ["WILDCARD"]],
      [`[TEXT] like "${KEY} what? st*r"`, ["WILDCARD", "WILDCARD_NOT"]],
      ['[TEXT] ends "st*r"', ["WILDCARD"]],
      ["[TEXT] ends %done", []],
      [`[TEXT] is "${KEY} C:\\\\data\\\\run7"`, ["BACKSLASH"]],
      // Code, name, and any field
      ["code is PLAIN", ["PLAIN"]],
      ["code starts wild", ["WILDCARD", "WILDCARD_NOT"]],
      ["code ends _not", ["UNDERSCORE_NOT", "WILDCARD_NOT"]],
      ["code like KID_?", ["KID_A", "KID_B"]],
      ["code is plain", ["PLAIN"]],
      ["any is banana", ["TWO_VALUES"]],
      ["any starts banan", ["TWO_VALUES"]],
      ["any ends nana", ["TWO_VALUES"]],
      ["any like ban*", ["TWO_VALUES"]],
      ["any word banana", ["TWO_VALUES"]],
      ["any contains anan", ["TWO_VALUES"]],
      ["any is PLAIN", ["PLAIN"]],
      ["any word plain", ["PLAIN"]],
      // Numbers
      ["[COUNT] is 8675309", ["NUMBERS"]],
      ["[COUNT] > 8675308", ["NUMBERS"]],
      ["[COUNT] > 8675309", []],
      ["[COUNT] >= 8675309", ["NUMBERS"]],
      ["[VALUE] < 2.75", ["NEGATIVE"]],
      ["[VALUE] <= 2.75", ["NEGATIVE", "NUMBERS"]],
      ["[VALUE] between -100 and 0", ["NEGATIVE"]],
      ["[VALUE] in (2.75, 7)", ["NUMBERS"]],
      // Days
      ["[DAY] is 2031-02-03", ["DATES"]],
      ["[DAY] > 2031-02-03", []],
      ["[DAY] >= 2031-02-03", ["DATES"]],
      ["[DAY] < 2031-02-04", ["DATES"]],
      ["[TIME] > 2031-04-05", ["LATE"]],
      ["[TIME] < 2031-04-06", ["DATES"]],
      ["[TIME] between 2031-04-05 and 2031-04-06", ["DATES", "LATE"]],
      ["[TIME] last 5 year", []],
      // Choices, and links
      ["[TERM] is T_TWO", ["TERM"]],
      ["[TERM] in (T_ONE, T_TWO)", ["TERM"]],
      ["[FLAG] is true", ["NUMBERS"]],
      ["[LINK] is LINKED", ["LINK"]],
      ["[LINK] contains INKE", ["LINK"]],
      // Without a value
      ["[NOTE] is not empty", ["LINES", "LONG", "TWO_VALUES"]],
      ["[COUNT] is not empty", ["NEGATIVE", "NUMBERS"]],
      ["[VALUE] is not empty", ["NEGATIVE", "NUMBERS"]],
      ["[FLAG] is not empty", ["NEGATIVE", "NUMBERS"]],
      ["[DAY] is not empty", ["DATES"]],
      ["[TIME] is not empty", ["DATES", "LATE"]],
      ["[TERM] is not empty", ["TERM"]],
      ["[LINK] is not empty", ["LINK"]],
      ["name is not empty", []],
      ["collection is empty", ["LOOSE"]],
      // Groups
      ["[NOTE] is banana or [COUNT] > 0", ["NUMBERS", "TWO_VALUES"]],
      ["([COUNT] > 0 or [COUNT] < 0) and [FLAG] is false", ["NEGATIVE"]],
      [
        "[COUNT] > 0 and [FLAG] is true or [FLAG] is false and [VALUE] < 0",
        ["NEGATIVE", "NUMBERS"],
      ],
      ["[COUNT] is not empty and not ([FLAG] is true)", ["NEGATIVE"]],
      [
        "[NOTE] is not empty and not ([NOTE] is banana or [NOTE] contains line)",
        ["LONG"],
      ],
      [
        "[COUNT] is not empty and not ([COUNT] > 0 and [FLAG] is true)",
        ["NEGATIVE"],
      ],
      ["not (not ([NOTE] is banana))", ["TWO_VALUES"]],
      [
        "not (not ([COUNT] > 0 or [NOTE] is banana))",
        ["NUMBERS", "TWO_VALUES"],
      ],
      // Related entities
      ["parent ()", ["GRANDKID", "KID_A", "KID_B"]],
      ["child ()", ["KID_A", "NEGATIVE", "NUMBERS", "TERM"]],
      ["parent ([COUNT] > 0)", ["KID_A"]],
      ["parent ([COUNT] > 0 or [COUNT] < 0)", ["KID_A", "KID_B"]],
      // The same parent has to match all of it.
      ["parent ([COUNT] > 0 and [TERM] is T_TWO)", []],
      ["parent ([COUNT] > 0) and parent ([TERM] is T_TWO)", ["KID_A"]],
      ["parent (parent ([COUNT] > 0))", ["GRANDKID"]],
      ["parent (child (code is GRANDKID))", ["GRANDKID"]],
      ["parent ([COUNT] is not empty and [FLAG] is not true)", ["KID_B"]],
      [
        "parent (not ([FLAG] is true or code is KID_A or [TERM] is T_TWO))",
        ["KID_B"],
      ],
      ["parent ([COUNT] > 0) or code is PLAIN", ["KID_A", "PLAIN"]],
      ["collection (code is COLLECTION) and code is PLAIN", ["PLAIN"]],
      ["collection (code is NOWHERE)", []],
      [
        "collection (not (code is NOWHERE)) and code in (LOOSE, PLAIN)",
        ["PLAIN"],
      ],
      ["collection () and code in (LOOSE, PLAIN)", ["PLAIN"]],
    ])("%s: %j", async ([where, codes]) => {
      expect(await find(where)).toEqual(codes);
    });

    it.concurrent.for<[where: string, left: string[]]>([
      // "Not" also finds what has no value.
      ["[NOTE] is not banana", ["TWO_VALUES"]],
      ["[NOTE] not in (apple, banana)", ["TWO_VALUES"]],
      ['[TEXT] not word "calibration spectrometer"', ["PLAIN"]],
      ["[NOTE] not ends nana", ["TWO_VALUES"]],
      ["[NOTE] is empty", ["LINES", "LONG", "TWO_VALUES"]],
      ["[COUNT] is empty", ["NEGATIVE", "NUMBERS"]],
      ["[COUNT] is not 8675309", ["NUMBERS"]],
      ["[COUNT] not between 0 and 1e9", ["NUMBERS"]],
      ["[VALUE] not in (2.75, -98.25)", ["NEGATIVE", "NUMBERS"]],
      ["[FLAG] is empty", ["NEGATIVE", "NUMBERS"]],
      ["[FLAG] is not true", ["NUMBERS"]],
      ["[DAY] is empty", ["DATES"]],
      ["[TIME] is empty", ["DATES", "LATE"]],
      ["[TERM] is empty", ["TERM"]],
      ["[LINK] is empty", ["LINK"]],
      ["name is empty", []],
      ["collection is not empty", ["LOOSE"]],
      ["any not contains anan", ["TWO_VALUES"]],
      ["any is not banana", ["TWO_VALUES"]],
      ["not (code is PLAIN or code is LONG)", ["LONG", "PLAIN"]],
      ["not ([COUNT] > 0 and [FLAG] is true)", ["NUMBERS"]],
      ["code is not PLAIN and code is not LONG", ["LONG", "PLAIN"]],
      ["created last 1 day and by is @me", []],
      ["modified this year or modified last 1 week", []],
      ["changedBy is not nobody", []],
    ])("%s: all but %j", async ([where, left]) => {
      expect(await find(where)).toEqual(without(...left));
    });

    it("shows the values of the properties it searches", async () => {
      const { rows } = await advanced(
        "[VALUE] <= 2.75 and [NOTE] is empty and ([VALUE] > 0 or [VALUE] < 0)",
      );
      const row = rows.find(({ code }) => code === "NUMBERS");
      expect(Number(row?.values[data.propertyCode("VALUE")])).toBe(2.75);
      expect(Object.keys(row?.values ?? {})).toHaveLength(2);
    });

    it("counts all of a kind, and what does not match, for every kind", async () => {
      // Not what other tests create at the moment.
      const day = new Date(Date.now() - 2 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      for (const kind of ["COLLECTION", "OBJECT", "DATASET"] as const) {
        const count = async (where: string) =>
          (await advanced(`modified < ${day} and (${where})`, { kind })).counts[
            kind
          ] ?? NaN;
        const all = await count("created > 2000-01-01");
        await Promise.all(
          [
            "code contains 1",
            "code like *1*",
            "any contains a",
            "any starts a",
            "any word test",
            "name is empty",
            "[TEXT] is empty",
            "[COUNT] > 1",
            "[COUNT] is empty",
            "[DAY] is empty",
            "[FLAG] is empty",
            "[TERM] is T_ONE",
            "space is DEFAULT",
            "by is @me",
            "tag is NLB_NONE",
            "created this year",
            ...(kind === "COLLECTION" ? [] : ["collection is empty"]),
          ].map(async (where) => {
            const [found, others] = [
              await count(where),
              await count(`not (${where})`),
            ];
            expect(found + others, `${kind}: ${where}`).toBe(all);
          }),
        );
      }
    });

    it("shows the chosen columns in their order", async () => {
      const chosen = [
        data.propertyCode("VALUE"),
        data.propertyCode("COUNT"),
        "NLB_NOWHERE",
      ];
      const { columns, result } = await fetchAdvancedSearch(session, {
        ...EMPTY_SEARCH,
        kind: "OBJECT",
        where: `code is NUMBERS and type is ${data.typeCode}`,
        columns: chosen,
      });
      expect(columns.map(({ propertyType }) => propertyType?.code)).toEqual(
        chosen.slice(0, 2),
      );
      expect(Number(result?.rows[0].values[chosen[1]])).toBe(8675309);
    });

    it("can do its examples", async () => {
      for (const { where } of ADVANCED_EXAMPLES.flatMap((t) => t.examples))
        expect((await advanced(where)).kind).toBe("OBJECT");
    });

    it("finds many codes at once", async () => {
      const codes = ["PLAIN", ...Array.from({ length: 98 }, (_, i) => `X${i}`)];
      expect(await find(`code in (${codes.join(", ")})`)).toEqual(["PLAIN"]);
    });

    it("lists the properties of every type", async () => {
      const { propertyTypes, codesOfType } = await fetchKindProperties(
        session,
        "OBJECT",
      );
      const own = Object.keys(DATA_TYPES).map((property) =>
        data.propertyCode(property as TestProperty),
      );
      expect(codesOfType[data.typeCode].toSorted()).toEqual(own.toSorted());
      const term = propertyTypes.find(
        ({ code }) => code === data.propertyCode("TERM"),
      );
      expect(term?.vocabularyTerms).toHaveLength(3);
    });

    it("finds datasets by what they belong to", async () => {
      const count = async (where: string) =>
        (await advanced(where, { kind: "DATASET" })).counts.DATASET ?? NaN;
      const all = await count("created > 2000-01-01");
      const ofObjects = await count("object ()");
      expect(ofObjects).toBeLessThanOrEqual(all);
      expect(await count("object (code like *)")).toBe(ofObjects);
      expect(await count("collection ()")).toBeLessThanOrEqual(all);
      expect(await count("parent () or child ()")).toBeLessThanOrEqual(all);
    });
  });

  describe("with filters", () => {
    /** As the page does, with the filters that the type offers. */
    async function filtered(
      filters: Partial<Record<TestProperty | (string & {}), string>>,
      patch: Partial<SearchQuery> = {},
    ) {
      const query: SearchQuery = {
        ...EMPTY_SEARCH,
        kind: "OBJECT",
        ...patch,
        filters: [
          { id: "type", value: data.typeCode },
          ...Object.entries(filters).map(([id, value = ""]) => ({
            id: id.replace(/[A-Z]+$/, (property) =>
              property in DATA_TYPES
                ? `p.${data.propertyCode(property as TestProperty)}`
                : property,
            ),
            value: value.replace("TYPE", data.typeCode),
          })),
        ],
      };
      const options = await fetchSearchOptions(session, query);
      const fields = getFilterFields(query.kind ?? "OBJECT", options);
      const { active, problems } = resolveFilters(fields, query.filters);
      expect(problems).toEqual([]);
      return fetchSearchPage(session, query, active);
    }

    it.concurrent.for<
      [filters: Partial<Record<TestProperty, string>>, codes: string[]]
    >([
      // Both ends belong to a range.
      [{ COUNT: "8675309" }, ["NUMBERS"]],
      [{ COUNT: "8675310.." }, []],
      [{ COUNT: "..8675308.5" }, ["NEGATIVE"]],
      [{ COUNT: "-7418529..8675309" }, ["NEGATIVE", "NUMBERS"]],
      [{ COUNT: "..1e19" }, ["NEGATIVE", "NUMBERS"]],
      [{ VALUE: "2.75" }, ["NUMBERS"]],
      [{ VALUE: "2.7500001.." }, []],
      [{ VALUE: "..-98.25" }, ["NEGATIVE"]],
      [{ VALUE: "-1e300..1e300" }, ["NEGATIVE", "NUMBERS"]],
      // Days, and the last second of a day
      [{ DAY: "2031-02-03" }, ["DATES"]],
      [{ DAY: "2031-02-04.." }, []],
      [{ DAY: "..2031-02-02" }, []],
      [{ TIME: "2031-04-05" }, ["DATES"]],
      [{ TIME: "2031-04-06.." }, ["LATE"]],
      [{ TIME: "2031-04-06" }, ["LATE"]],
      [{ TIME: "2031-04-07" }, []],
      // One of several terms, not a part of one
      [{ TERM: "T_TWO" }, ["TERM"]],
      [{ TERM: "T_ONE,T_THREE" }, []],
      [{ TERM: "T_ONE,T_TWO" }, ["TERM"]],
      [{ FLAG: "true" }, ["NUMBERS"]],
      [{ FLAG: "false" }, ["NEGATIVE"]],
      // Any part of a text, with its signs
      [{ TEXT: "PECTRO" }, ["PLAIN"]],
      [{ TEXT: "spectrometer cali" }, ["PLAIN"]],
      [{ TEXT: "calibration spectrometer" }, []],
      [{ TEXT: "max%" }, ["PERCENT"]],
      [{ TEXT: "a%d" }, []],
      [{ TEXT: "what?" }, ["WILDCARD"]],
      [{ TEXT: "st*r" }, ["WILDCARD"]],
      [{ TEXT: "run_7b" }, ["UNDERSCORE"]],
      [{ TEXT: 'it\'s the "best"' }, ["QUOTES"]],
      [{ TEXT: "C:\\data\\" }, ["BACKSLASH"]],
      [{ TEXT: "C:\\data" }, ["BACKSLASH"]],
      [{ TEXT: "ata\\run" }, ["BACKSLASH"]],
      [{ TEXT: "größe" }, ["UMLAUT"]],
      [{ TEXT: "日本" }, ["JAPANESE"]],
      [{ NOTE: "endword" }, ["LONG"]],
      [{ LINK: "LINKED" }, ["LINK"]],
      [{ LINK: "PLAIN" }, []],
      // All filters have to match.
      [{ COUNT: "0..", FLAG: "true", VALUE: "2..3" }, ["NUMBERS"]],
      [{ COUNT: "0..", FLAG: "false" }, []],
    ])("%j finds %j", async ([filters, codes]) => {
      const page = await filtered(filters);
      expect(codesOf(page)).toEqual(codes);
      expect(page.counts.OBJECT).toBe(codes.length);
    });

    it.concurrent.for<
      [filters: Partial<Record<TestProperty, string>>, left: string[]]
    >([
      // Also what has no value is left.
      [{ COUNT: "!0.." }, ["NUMBERS"]],
      [{ COUNT: "!-7418529..8675309" }, ["NEGATIVE", "NUMBERS"]],
      [{ DAY: "!2031-02-03" }, ["DATES"]],
      [{ TIME: "!2031-04-06" }, ["LATE"]],
      [{ TERM: "!T_TWO" }, ["TERM"]],
      [{ TERM: "!T_ONE,T_TWO" }, ["TERM"]],
      [{ FLAG: "!true" }, ["NUMBERS"]],
      [{ TEXT: "!what?" }, ["WILDCARD"]],
      [{ TEXT: "!nowhere" }, []],
      [{ LINK: "!LINKED" }, ["LINK"]],
      [{ FLAG: "!true", TERM: "!T_TWO" }, ["NUMBERS", "TERM"]],
    ])("%j leaves out only %j", async ([filters, codes]) => {
      const page = await filtered(filters);
      expect(page.counts.OBJECT).toBe(OBJECTS.length - codes.length);
      expect(codesOf(page)).toEqual(
        OBJECTS.map(({ code }) => code)
          .filter((code) => !codes.includes(code))
          .toSorted(),
      );
    });

    it("leaves out nothing for a value that starts with a sign", async () => {
      expect(codesOf(await filtered({ TEXT: "=!" }))).toEqual([]);
    });

    it.concurrent.for<[filters: Record<string, string>, codes: string[]]>([
      [{ "parent.type": "TYPE" }, ["GRANDKID", "KID_A", "KID_B"]],
      [{ "parent.type": "TYPE", "parent.COUNT": "0.." }, ["KID_A"]],
      [
        { "parent.type": "TYPE", "parent.TERM": "T_ONE,T_TWO" },
        ["KID_A", "KID_B"],
      ],
      [{ "parent.text": "kid_" }, ["GRANDKID"]],
      [{ "parent.text": "KID_B" }, []],
      // The same parent has to match all of them.
      [
        { "parent.type": "TYPE", "parent.COUNT": "0..", "parent.FLAG": "true" },
        ["KID_A"],
      ],
      [
        {
          "parent.type": "TYPE",
          "parent.COUNT": "0..",
          "parent.TERM": "T_TWO",
        },
        [],
      ],
      [{ "child.text": "KID_A" }, ["NUMBERS", "TERM"]],
      [{ "child.type": "TYPE" }, ["KID_A", "NEGATIVE", "NUMBERS", "TERM"]],
      [{ "parent.text": "NUMBERS", "child.text": "GRANDKID" }, ["KID_A"]],
      [{ "child.text": "KID_", FLAG: "!true" }, ["NEGATIVE", "TERM"]],
    ])("%j finds the relatives %j", async ([filters, codes]) => {
      const page = await filtered(filters);
      expect(codesOf(page)).toEqual(codes);
      expect(page.counts.OBJECT).toBe(codes.length);
    });

    it("reads days in the time zone of the search", async () => {
      // The last second of the day in UTC is the next day in Berlin, and the same in New York.
      const on = async (day: string, timeZone: string) =>
        codesOf(await filtered({ TIME: day }, { timeZone }));
      expect(await on("2031-04-07", "Europe/Berlin")).toEqual(["LATE"]);
      expect(await on("2031-04-06", "Europe/Berlin")).toEqual([]);
      expect(await on("2031-04-06", "America/New_York")).toEqual(["LATE"]);
    });

    it("combines a text, filters, and the values of the properties", async () => {
      const { rows } = await filtered({ VALUE: "..3" }, { text: KEY });
      expect(codesOf({ rows })).toEqual(["NEGATIVE", "NUMBERS"]);
      const [row] = rows.filter(({ code }) => code === "NUMBERS");
      expect(Number(row.values[data.propertyCode("VALUE")])).toBe(2.75);
      expect(Object.keys(row.values)).toHaveLength(1);
    });

    it("finds by place, person, and date", async () => {
      const count = async (filters: Record<string, string>) =>
        (await filtered(filters)).counts.OBJECT;
      const { code, projectId } = data.space;
      expect(await count({ space: code })).toBe(OBJECTS.length);
      expect(await count({ project: projectId })).toBe(OBJECTS.length);
      expect(await count({ collection: data.collectionId })).toBe(
        OBJECTS.length - 1,
      );
      expect(await count({ space: "NLB_NOWHERE" })).toBe(0);
      expect(
        await count({
          space: code,
          project: projectId,
          collection: data.collectionId,
        }),
      ).toBe(OBJECTS.length - 1);
      expect(await count({ space: "DEFAULT", project: projectId })).toBe(0);
      expect(await count({ by: userId })).toBe(OBJECTS.length);
      expect(await count({ changedBy: "nobody" })).toBe(0);
      const day = (offset: number) =>
        new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
      expect(await count({ created: `${day(-1)}..${day(1)}` })).toBe(
        OBJECTS.length,
      );
      expect(await count({ created: `${day(2)}..` })).toBe(0);
      expect(await count({ modified: `..${day(-2)}` })).toBe(0);
      expect(await count({ created: "0001-01-01..9999-12-31" })).toBe(
        OBJECTS.length,
      );
    });

    // openBIS mixes up dates that it gets as text at the same time.
    it("finds the same in many searches by date at once", async () => {
      const found = await Promise.all(
        Array.from({ length: 150 }, () =>
          filtered({ created: "2020-01-01..", TIME: "2031-04-05..2031-04-06" }),
        ),
      );
      const results = found.map((page) => codesOf(page).join());
      expect([...new Set(results)]).toEqual(["DATES,LATE"]);
    });

    it("finds by one of several tags, in every kind that has tags", async () => {
      const tags = [`${data.prefix}_A`, `${data.prefix}_B`];
      await sendTagPatch(session, "OBJECT", data.ids.PLAIN, {
        add: [tags[0]],
        remove: [],
      });
      await sendTagPatch(session, "OBJECT", data.ids.LONG, {
        add: [tags[1]],
        remove: [],
      });
      expect(codesOf(await filtered({ tag: tags[0] }))).toEqual(["PLAIN"]);
      expect(codesOf(await filtered({ tag: tags.join(",") }))).toEqual([
        "LONG",
        "PLAIN",
      ]);
      expect(codesOf(await filtered({ tag: `${tags[0]}X` }))).toEqual([]);
      expect(
        (await filtered({ tag: `!${tags.join(",")}` })).counts.OBJECT,
      ).toBe(OBJECTS.length - 2);
      await callOpenbis(session, "deleteTags", [
        tags.map((tag) =>
          dto("tag.id.TagPermId", { permId: `/${userId}/${tag}` }),
        ),
        dto("tag.delete.TagDeletionOptions", { reason: "Test of the search" }),
      ]);
    });

    it("counts all entities with a filter, and without what matches it", async () => {
      // Not what other tests create at the moment.
      const old = {
        id: "modified",
        value: `..${new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10)}`,
      };
      for (const kind of ["COLLECTION", "OBJECT", "DATASET"] as const) {
        const first = { ...EMPTY_SEARCH, kind, filters: [old] };
        const options = await fetchSearchOptions(session, first);
        const count = async (...filters: SearchFilter[]) => {
          const fields = getFilterFields(kind, options);
          const { active } = resolveFilters(fields, [old, ...filters]);
          expect(active).toHaveLength(filters.length + 1);
          return (await fetchSearchPage(session, first, active)).counts;
        };
        const all = await count();
        const projects = await fetchFilterChoices(session, "project");
        const types = options.types[kind].map(({ code }) => code);
        for (const [id, value] of [
          ["type", types[0]],
          ["type", types.slice(0, 3).join(",")],
          ["space", "DEFAULT"],
          ["project", projects.at(-1)?.value ?? ""],
          ["created", "2020-01-01.."],
          ["created", "..2010-01-01"],
          ["by", userId],
          ["changedBy", userId],
          ["tag", options.tags[0] ?? "NLB_NONE"],
        ]) {
          const matching = await count({ id, value });
          const others = await count({ id, value: `!${value}` });
          expect(matching[kind] + others[kind], `${kind} ${id}=${value}`).toBe(
            all[kind],
          );
          // openBIS would ignore the sign for them.
          expect(others).toMatchObject({ SPACE: 0, PROJECT: 0 });
          if (id !== "type") continue;
          // Only this kind has the type.
          expect(matching).toEqual({
            SPACE: 0,
            PROJECT: 0,
            COLLECTION: 0,
            OBJECT: 0,
            DATASET: 0,
            [kind]: matching[kind],
          });
        }
      }
    });

    it("offers the places and persons, but names only the chosen ones at first", async () => {
      const { code, projectId } = data.space;
      const chosen = {
        project: projectId,
        by: userId,
        changedBy: "nobody",
      };
      const options = await fetchSearchOptions(session, {
        kind: "OBJECT",
        filters: Object.entries(chosen).map(([id, value]) => ({ id, value })),
      });
      expect(options.places).toMatchObject([
        { kind: "PROJECT", identifier: `/${code}/PROJECT` },
      ]);
      expect(options.persons.map((person) => person.userId)).toEqual([userId]);

      const [spaces, projects, collections, persons] = await Promise.all(
        CHOICE_SOURCES.map(async (source) =>
          (await fetchFilterChoices(session, source))
            .map(({ value }) => value)
            .filter((value) =>
              [code, projectId, data.collectionId, userId].includes(value),
            ),
        ),
      );
      expect(spaces).toEqual([code]);
      expect(projects).toEqual([projectId]);
      expect(collections).toEqual([data.collectionId]);
      expect(persons).toEqual([userId]);
    });

    it("offers only what is in the chosen space and project", async () => {
      const { code, projectId } = data.space;
      const offered = async (
        source: "project" | "collection",
        filters: SearchFilter[],
      ) => {
        const fields = getFilterFields(
          null,
          await fetchSearchOptions(session, { kind: null, filters }),
        );
        const field = fields.find(({ id }) => id === source);
        if (!field) throw new Error(`No filter ${source}`);
        const choices = await fetchFilterChoices(session, source);
        return narrowPlaces({ ...field, choices }, fields, filters).choices;
      };
      const inSpace = { id: "space", value: code };
      const inProject = { id: "project", value: projectId };
      const project = [{ value: projectId, label: `/${code}/PROJECT` }];
      const collection = [
        expect.objectContaining({ value: data.collectionId }),
      ];
      expect(await offered("project", [inSpace])).toEqual(project);
      expect(await offered("collection", [inSpace])).toEqual(collection);
      expect(await offered("collection", [inProject])).toEqual(collection);
      expect((await offered("project", []))?.length).toBeGreaterThan(1);
    });

    it("accepts filters for related datasets and objects", async () => {
      const type = async (kind: "OBJECT" | "DATASET") =>
        (await fetchSearchOptions(session, { kind, filters: [] })).types[
          kind
        ][0].code;
      const [objectType, datasetType] = [
        await type("OBJECT"),
        await type("DATASET"),
      ];
      const query: SearchQuery = { ...EMPTY_SEARCH, kind: "DATASET" };
      for (const filters of [
        [{ id: "object.type", value: objectType }],
        [{ id: "object.text", value: "a" }],
        [
          { id: "parent.type", value: datasetType },
          { id: "child.text", value: "2" },
        ],
      ]) {
        const options = await fetchSearchOptions(session, {
          ...query,
          filters,
        });
        const { active } = resolveFilters(
          getFilterFields("DATASET", options),
          filters,
        );
        expect(active).toHaveLength(filters.length);
        const { counts } = await fetchSearchPage(session, query, active);
        expect(counts.DATASET).toBeGreaterThanOrEqual(0);
      }
    });

    it("accepts filters for every kind", async () => {
      const day = "2000-01-01..";
      const { code } = data.space;
      for (const filters of [
        { created: day },
        { modified: day },
        { by: userId },
        { changedBy: userId },
        { space: code },
        { project: data.space.projectId },
        { collection: data.collectionId },
        { tag: "NLB_NONE" },
      ]) {
        const query: SearchQuery = {
          ...EMPTY_SEARCH,
          filters: Object.entries(filters).map(([id, value]) => ({
            id,
            value,
          })),
        };
        const fields = getFilterFields(
          "OBJECT",
          await fetchSearchOptions(session, query),
        );
        const { active } = resolveFilters(fields, query.filters);
        expect(active).toHaveLength(1);
        const { counts } = await fetchSearchPage(session, query, active);
        if ("created" in filters) {
          // A new server has no datasets.
          const { DATASET, ...others } = counts;
          expect(DATASET).toBeGreaterThanOrEqual(0);
          expect(Math.min(...Object.values(others))).toBeGreaterThan(0);
        }
        if (filters.space === code)
          expect(counts).toMatchObject({
            SPACE: 0,
            PROJECT: 1,
            COLLECTION: 1,
            OBJECT: OBJECTS.length,
          });
      }
    });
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
    // Such a filter can come with a link.
    const options = await fetchSearchOptions(other, {
      kind: "OBJECT",
      filters: [
        { id: "project", value: data.space.projectId },
        { id: "by", value: userId },
      ],
    });
    expect(options.places).toEqual([]);
    const places = await fetchFilterChoices(other, "collection");
    expect(places.map(({ value }) => value)).not.toContain(data.collectionId);
    expect(await fetchFilterChoices(other, "persons")).not.toEqual([]);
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
