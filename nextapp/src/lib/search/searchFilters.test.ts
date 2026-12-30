import { describe, expect, it } from "vitest";

import { getMockObjects } from "@/lib/mocks/mockEntities";
import { PROPERTY_LAYOUT, type PropertyDataType } from "@/lib/properties/model";
import { getSearchPageDataMock } from "./mockProvider";
import {
  formatFilterValue,
  parseFilterValue,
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
  withKind,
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

  it("removes types and properties together, and in another kind", () => {
    const filters = [TYPE, { id: "tag", value: "a" }, property("X", "1")];
    const left = [{ id: "tag", value: "a" }];
    expect(setFilter(filters, "type", null)).toEqual(left);
    expect(withKind(query(filters), "DATASET").filters).toEqual(left);
    expect(withKind(query(filters), "OBJECT").filters).toEqual(filters);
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

  it("counts other kinds without the type", () => {
    const { result } = find([TYPE, { id: "space", value: "SPACE_ONE" }]);
    expect(result?.counts.PROJECT).toBeGreaterThan(0);
    expect(result?.counts.COLLECTION).toBeGreaterThan(0);
    expect(result?.counts.SPACE).toBe(0);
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
