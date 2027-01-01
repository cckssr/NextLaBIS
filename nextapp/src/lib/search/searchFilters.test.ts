import { describe, expect, it } from "vitest";

import { getMockObjects } from "@/lib/mocks/mockEntities";
import { PROPERTY_LAYOUT, type PropertyDataType } from "@/lib/properties/model";
import { getSearchPageDataMock } from "./mockProvider";
import {
  formatFilterValue,
  narrowPlaces,
  joinExcluded,
  parseFilterValue,
  splitExcluded,
  toInstants,
  toRangeValue,
  type FilterField,
} from "./searchFilters";
import {
  EMPTY_SEARCH,
  isPlaceFilter,
  parseSearchQuery,
  searchHref,
  setFilter,
  type SearchFilter,
  type SearchQuery,
} from "./searchQuery";

const object = getMockObjects().find(({ code }) => code === "QD_B1_001");
/** Where that object is. */
const PLACES = {
  projectId: object?.project?.permId ?? "",
  collectionId: object?.collection?.permId ?? "",
};

const TYPE = { id: "type", value: "QUANTUM_DOT_SAMPLE" };
const property = (code: string, value: string): SearchFilter => ({
  id: `p.QUANTUM_DOT_SAMPLE.${code}`,
  value,
});

const query = (
  filters: SearchFilter[],
  patch: Partial<SearchQuery> = {},
): SearchQuery => ({ ...EMPTY_SEARCH, kind: "OBJECT", ...patch, filters });

const find = (...args: Parameters<typeof query>) =>
  getSearchPageDataMock(query(...args));
const codes = (...args: Parameters<typeof query>) =>
  find(...args).result?.rows.map(({ code }) => code) ?? [];

it.each([
  ["OBJECT", "Object type"],
  ["COLLECTION", "Collection type"],
  ["DATASET", "Dataset type"],
  ["PROJECT", undefined],
] as const)("names the type filter after the kind %s", (kind, label) => {
  const { fields } = getSearchPageDataMock(query([], { kind }));
  expect(fields.find(({ id }) => id === "type")?.label).toBe(label);
});

describe("filters in the address", () => {
  const paramsOf = (href: string) =>
    Object.fromEntries(new URL(href, "http://localhost").searchParams);

  it.each([
    query([TYPE, property("PREPARATION_NOTES", "a & b=c, 50%")]),
    query([{ id: "project", value: "2024-1" }], { kind: null }),
    query([{ id: "created", value: "2024-01-01.." }], {
      timeZone: "Europe/Berlin",
      page: 2,
    }),
  ])("keeps them", (search) => {
    expect(parseSearchQuery(paramsOf(searchHref(search)))).toEqual(search);
  });

  it("ignores what is no filter, and types without a kind that has them", () => {
    expect(
      parseSearchQuery({ type: "A", "p.X": "1", tag: " ", foo: "1", tz: "X" }),
    ).toEqual(EMPTY_SEARCH);
    expect(parseSearchQuery({ kind: "space", type: "A" }).filters).toEqual([]);
  });

  it("has a kind only if there is something to search for", () => {
    // E.g. from an advanced search without conditions.
    expect(parseSearchQuery({ kind: "dataset" })).toEqual(EMPTY_SEARCH);
    expect(parseSearchQuery({ kind: "dataset", q: "qd" }).kind).toBe("DATASET");
    expect(parseSearchQuery({ kind: "dataset", where: "" }).kind).toBe(
      "DATASET",
    );
  });

  it("removes types and properties together", () => {
    const filters = [TYPE, { id: "tag", value: "a" }, property("X", "1")];
    const left = [{ id: "tag", value: "a" }];
    expect(setFilter(filters, "type", null)).toEqual(left);
    // An excluded type offers no properties.
    expect(setFilter(filters, "type", "!A")).toEqual([
      { id: "type", value: "!A" },
      ...left,
    ]);
  });

  it("removes the type of the parents with their properties only", () => {
    const own = [TYPE, property("X", "1")];
    const ofParent = own.map(({ id, value }) => ({
      id: `parent.${id}`,
      value,
    }));
    expect(setFilter([...own, ...ofParent], "parent.type", null)).toEqual(own);
    expect(setFilter([...own, ...ofParent], "type", null)).toEqual(ofParent);
  });

  it("excludes only in kinds with types", () => {
    const filters = [{ id: "tag", value: "!a" }];
    expect(parseSearchQuery({ tag: "!a" }).filters).toEqual([]);
    expect(parseSearchQuery({ tag: "!a", kind: "dataset" }).filters).toEqual(
      filters,
    );
  });
});

describe("the value of a filter", () => {
  const numbers: FilterField = { id: "n", label: "Size", form: "numbers" };
  const days: FilterField = { id: "d", label: "Day", form: "days" };

  it.each([
    ["2..8", 2, 8],
    ["2..", 2, null],
    ["..-1.5e3", null, -1500],
    ["5", 5, 5],
  ])("reads the range %s", (value, from, to) => {
    expect(parseFilterValue(numbers, value)).toEqual({
      form: "numbers",
      range: { from, to },
    });
  });

  it.each(["", "..", "a..b", "1..2..3", "NaN", "Infinity", "8..2"])(
    "refuses the range %j",
    (value) => expect(parseFilterValue(numbers, value)).toBeNull(),
  );

  it.each([
    "2024-02-30",
    "15.01.2024",
    "2024",
    "x..",
    "2025-01-01..2024-01-01",
  ])("refuses the day %s", (value) =>
    expect(parseFilterValue(days, value)).toBeNull(),
  );

  it("is written with one value for equal ends", () => {
    expect(toRangeValue("2", "8")).toBe("2..8");
    expect(toRangeValue("", "8")).toBe("..8");
    expect(toRangeValue("5", "5")).toBe("5");
    expect(toRangeValue("", "")).toBeNull();
  });

  it("is one line of text", () => {
    const format = (field: FilterField, value: string) =>
      formatFilterValue(field, value, (day) => day, String);
    expect(format(numbers, "2..8")).toBe("2 – 8");
    expect(format(numbers, "..8")).toBe("at most 8");
    expect(format(numbers, "!2..8")).toBe("not 2 – 8");
    const text: FilterField = { id: "t", label: "Notes", form: "text" };
    expect(format(text, "=!a")).toBe("“!a”");
    expect(format(text, "!=a")).toBe("not “=a”");
    expect(format(days, "2024-01-01..")).toBe("from 2024-01-01");
    const choices = ["A", "B", "C"].map((v) => ({ value: v, label: `L${v}` }));
    const choice: FilterField = {
      id: "c",
      label: "Type",
      form: "choice",
      choices,
      isMultiple: true,
    };
    expect(format(choice, "A,B")).toBe("LA or LB");
    expect(format(choice, "A,B,C")).toBe("LA or 2 others");
  });

  it.each([
    [true, "2..8", "!2..8"],
    [true, "!a", "!!a"],
    [false, "2..8", "2..8"],
    [false, "!a", "=!a"],
    [false, "=a", "==a"],
  ])("says whether it is excluded: %s %s", (isExcluded, value, joined) => {
    expect(joinExcluded(isExcluded, value)).toBe(joined);
    expect(splitExcluded(joined)).toEqual({ isExcluded, value });
  });

  it("has whole days in the time zone, also when the clocks change", () => {
    expect(
      toInstants({ from: "2026-03-29", to: "2026-03-29" }, "Europe/Berlin"),
    ).toEqual({
      from: "2026-03-28T23:00:00+00:00",
      to: "2026-03-29T21:59:59+00:00",
    });
  });
});

describe("a search with filters", () => {
  it("needs no text", () => {
    expect(codes([TYPE]).length).toBeGreaterThan(0);
    expect(find([]).result).toBeNull();
  });

  it("offers a filter for every data type that openBIS searches", () => {
    const types = find([TYPE]).fields.flatMap(
      ({ propertyType }) => propertyType?.dataType ?? [],
    );
    const missing = (Object.keys(PROPERTY_LAYOUT) as PropertyDataType[]).filter(
      (dataType) => !types.includes(dataType),
    );
    expect(missing.toSorted()).toEqual([
      "ARRAY_INTEGER",
      "ARRAY_REAL",
      "ARRAY_STRING",
      "ARRAY_TIMESTAMP",
      "MATERIAL",
    ]);
  });

  it.each([
    property("CORE_MATERIAL", "CDSE,INP"),
    property("PARTICLE_SIZE_NM", "0..100"),
    property("IS_VALIDATED", "true"),
    property("SYNTHESIS_DATE", "2000-01-01.."),
    property("EXPIRATION_DATE", "2000-01-01.."),
    property("PREPARATION_NOTES", "WASHED"),
    property("PRECURSOR", "PRECURSOR_0"),
    { id: "space", value: "SPACE_ONE" },
    { id: "created", value: "2000-01-01.." },
  ])("finds an object by %j, and none outside", (filter) => {
    expect(codes([TYPE, filter])).toContain("QD_B1_001");
  });

  it.each([
    property("CORE_MATERIAL", "PBS"),
    property("PARTICLE_SIZE_NM", "100.."),
    property("SYNTHESIS_DATE", "..2000-01-01"),
    property("EXPIRATION_DATE", "..2000-01-01"),
    property("PREPARATION_NOTES", "nowhere"),
    { id: "space", value: "LAB" },
    { id: "modified", value: "..2000-01-01" },
    { id: "by", value: "nobody" },
    { id: "tag", value: "nothing" },
  ])("does not find it by %j", (filter) => {
    expect(codes([TYPE, filter])).not.toContain("QD_B1_001");
  });

  it.each([
    property("PARTICLE_SIZE_NM", "0..100"),
    property("CORE_MATERIAL", "CDSE,INP"),
    property("PREPARATION_NOTES", "washed"),
    { id: "space", value: "SPACE_ONE" },
    { id: "tag", value: "nothing" },
  ])("finds either by %j or without it", ({ id, value }) => {
    const count = (...filters: SearchFilter[]) =>
      find([TYPE, ...filters]).result?.counts.OBJECT ?? 0;
    const matching = count({ id, value });
    expect(matching + count({ id, value: `!${value}` })).toBe(count());
  });

  it.each<[SearchFilter[], string[]]>([
    [[{ id: "parent.text", value: "hs_004" }], ["QD_HS_002", "QD_HS_003"]],
    [
      [
        { id: "parent.type", value: "QUANTUM_DOT_SAMPLE" },
        { id: "parent.p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL", value: "CDSE,INP" },
        { id: "parent.text", value: "B1_001" },
      ],
      ["QD_HS_002"],
    ],
    // One parent has to match both, not one of them each.
    [
      [
        { id: "parent.type", value: "PRECURSOR_SOLUTION" },
        { id: "parent.text", value: "QD_" },
      ],
      [],
    ],
    [[{ id: "child.type", value: "THERMAL_ANALYSIS" }], ["QD_TA_DSC_001"]],
  ])("finds objects by their relatives: %j", (filters, found) => {
    expect(find(filters).problems).toEqual([]);
    expect(codes(filters).toSorted()).toEqual(found);
  });

  it("finds datasets by their object, and by both ends of a relation", () => {
    const datasets = (filters: SearchFilter[]) =>
      codes(filters, { kind: "DATASET" });
    expect(datasets([{ id: "object.text", value: "QD_B1_001" }])).toHaveLength(
      3,
    );
    expect(datasets([{ id: "parent.type", value: "RAW_DATA" }])).toHaveLength(
      1,
    );
    expect(datasets([{ id: "child.type", value: "RAW_DATA" }])).toHaveLength(0);
  });

  it("excludes nothing for the relatives", () => {
    const { problems } = find([{ id: "parent.text", value: "!a" }]);
    expect(problems).toEqual(["Parent › Code or name cannot be excluded."]);
  });

  it("leaves out what does not fit, and says so", () => {
    const { problems, query: search } = find([
      TYPE,
      property("GONE", "1"),
      property("PARTICLE_SIZE_NM", "many"),
      property("CORE_MATERIAL", "GOLD"),
    ]);
    expect(problems).toHaveLength(3);
    expect(search.filters).toEqual([TYPE]);
  });

  it.each([
    TYPE,
    { id: "parent.type", value: "QUANTUM_DOT_SAMPLE" },
    { id: "child.text", value: "QD" },
  ])("finds no other kind with a filter that only objects have: $id", (own) => {
    const inSpace = { id: "space", value: "SPACE_ONE" };
    const without = find([inSpace]).result?.counts;
    expect(without?.PROJECT).toBeGreaterThan(0);
    expect(without?.COLLECTION).toBeGreaterThan(0);
    expect(find([inSpace, own]).result?.counts).toEqual({
      OBJECT: expect.any(Number),
      COLLECTION: 0,
      DATASET: 0,
      PROJECT: 0,
      SPACE: 0,
    });
  });

  it("finds no spaces and projects if something is excluded", () => {
    const { result } = find([{ id: "tag", value: "!NONE" }]);
    expect(result?.counts.COLLECTION).toBeGreaterThan(0);
    expect(result?.counts).toMatchObject({ PROJECT: 0, SPACE: 0 });
  });

  it("has a filter for each place an entity can be in", () => {
    const placesOf = (kind: SearchQuery["kind"]) =>
      find([], { kind }).fields.flatMap(({ id }) =>
        isPlaceFilter(id) ? id : [],
      );
    expect(placesOf("OBJECT")).toEqual(["space", "project", "collection"]);
    expect(placesOf("COLLECTION")).toEqual(["space", "project"]);
    expect(placesOf("PROJECT")).toEqual(["space"]);
    expect(placesOf("SPACE")).toEqual([]);
  });

  it("offers only what is in the chosen places", () => {
    const place = (id: string, ...labels: string[]): FilterField => ({
      id,
      label: id,
      form: "choice",
      choices: labels.map((label) => ({ value: `id of ${label}`, label })),
    });
    const fields = [
      place("space", "A", "AB"),
      place("project", "/A/P", "/A/PQ", "/AB/P"),
      place("collection", "/A/P/C", "/A/PQ/C", "/AB/P/C"),
    ];
    const offered = (index: number, ...filters: [string, string][]) =>
      narrowPlaces(
        fields[index],
        fields,
        filters.map(([id, value]) => ({ id, value })),
      ).choices?.map(({ label }) => label);
    const inSpace: [string, string] = ["space", "id of A"];
    const inProject: [string, string] = ["project", "id of /A/P"];
    expect(offered(0, inSpace, inProject)).toEqual(["A", "AB"]);
    expect(offered(1, inSpace)).toEqual(["/A/P", "/A/PQ"]);
    expect(offered(1, inProject)).toHaveLength(3);
    expect(offered(2, inSpace)).toEqual(["/A/P/C", "/A/PQ/C"]);
    expect(offered(2, inProject)).toEqual(["/A/P/C"]);
    // What is excluded does not say where to look.
    expect(offered(1, ["space", "!id of A"])).toHaveLength(3);
    // The chosen one stays.
    expect(offered(1, inSpace, ["project", "!id of /AB/P"])).toHaveLength(3);
  });

  it("combines the places", () => {
    const { projectId, collectionId } = PLACES;
    const inBoth = [
      { id: "space", value: "SPACE_ONE" },
      { id: "project", value: projectId },
      { id: "collection", value: collectionId },
    ];
    expect(codes(inBoth)).toContain("QD_B1_001");
    expect(
      codes([{ id: "space", value: "NANO_LAB" }, ...inBoth.slice(1)]),
    ).toEqual([]);
  });

  it("offers only the properties that all types have", () => {
    const propertiesOf = (value: string) =>
      find([{ id: "type", value }]).fields.filter((f) => f.propertyType).length;
    expect(propertiesOf("QUANTUM_DOT_SAMPLE,XRD")).toBeLessThan(
      propertiesOf("QUANTUM_DOT_SAMPLE"),
    );
  });
});
