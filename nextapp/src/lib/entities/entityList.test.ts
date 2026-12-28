import { describe, expect, it } from "vitest";

import { findMockCollection } from "@/lib/mocks/mockCollection";
import { getMockProjects } from "@/lib/mocks/mockEntities";
import {
  firstPageOf,
  LIST_PAGE_SIZE,
  parseListParams,
  type EntityListQuery,
} from "./entityList";
import { getObjectListMock } from "./entityListMock";
import { toListParams } from "./entityListRequests";

const screening = firstPageOf({
  kind: "OBJECT",
  place: { kind: "COLLECTION", id: findMockCollection("QD_SCREENING").permId },
});

describe("parseListParams", () => {
  it.each<EntityListQuery>([
    screening,
    {
      ...screening,
      text: "dot & 1",
      sort: { field: "modified", descending: true },
      page: 3,
    },
    { ...screening, sort: { field: "code", descending: false } },
    { ...screening, kind: "DATASET" },
    { ...screening, place: { kind: "SPACE", id: "LAB" } },
  ])("reads what the browser sends", (query) => {
    const sent = new URLSearchParams(toListParams(query).toString());
    expect(parseListParams(query.kind, sent)).toEqual(query);
  });

  it.each([
    ["OBJECT", ""],
    ["OBJECT", "in=/dataset/1"],
    ["DATASET", "in=/project/1"],
    ["PROJECT", "in=/space/1"],
    [null, "in=/space/1"],
    ["OBJECT", "in=/space/1&page=0"],
    ["OBJECT", "in=/space/1&page=1.5"],
    ["OBJECT", "in=/space/1&sort=name"],
  ])("refuses %s with %s", (kind, params) => {
    expect(parseListParams(kind, new URLSearchParams(params))).toBeNull();
  });
});

describe("lists of the mock data", () => {
  const codes = (query: EntityListQuery) =>
    getObjectListMock(query).rows.map(({ code }) => code);

  it("has pages", () => {
    const first = getObjectListMock(screening);
    expect(first.total).toBe(250);
    expect(first.rows).toHaveLength(LIST_PAGE_SIZE);
    expect(codes({ ...screening, page: 3 }).at(-1)).toBe("QD_SCR_250");
    expect(codes({ ...screening, page: 4 })).toEqual([]);
  });

  it("sorts before it cuts", () => {
    const sort = { field: "modified", descending: true } as const;
    expect(codes({ ...screening, sort })[0]).toBe("QD_SCR_250");
    // As plain text, like openBIS.
    const byCode = { field: "code", descending: false } as const;
    expect(codes({ ...screening, sort: byCode }).slice(0, 3)).toEqual([
      "QD_SCR_1",
      "QD_SCR_10",
      "QD_SCR_100",
    ]);
  });

  it("finds all words, in upper or lower case", () => {
    const text = "scr_2 reference";
    expect(codes({ ...screening, text })).toEqual([
      "QD_SCR_20",
      "QD_SCR_200",
      "QD_SCR_210",
      "QD_SCR_220",
      "QD_SCR_230",
      "QD_SCR_240",
      "QD_SCR_250",
    ]);
  });

  it("finds objects of a project by their collection", () => {
    const project = getMockProjects().find((p) => p.code === "QD_CHAR_2024")!;
    const list = firstPageOf({
      kind: "OBJECT",
      place: { kind: "PROJECT", id: project.permId },
    });
    const found = getObjectListMock({ ...list, text: "archived_data" });
    expect(found.total).toBeGreaterThan(0);
    for (const { collection } of found.rows)
      expect(collection?.code).toBe("QD_ARCHIVED_DATA");
  });
});
