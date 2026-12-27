import { describe, expect, it } from "vitest";

import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import type { NavigationNode, NavigationSort } from "./model";
import { selectNavigationChildren } from "./selectNavigationChildren";

function node(
  kind: OpenbisEntityKind,
  code: string,
  name: string | null,
  created: string,
  changed = created,
): NavigationNode {
  return {
    kind,
    permId: code as OpenbisPermId,
    code,
    name,
    registrationDate: new Date(created),
    modificationDate: new Date(changed),
  };
}

const children = [
  node("OBJECT", "ENTRY1", "Run 10", "2026-01-01", "2026-02-20"),
  node("OBJECT", "ENTRY2", "Run 9", "2026-01-03"),
  node("OBJECT", "ENTRY3", null, "2026-01-02"),
  node("COLLECTION", "EXP2", "Series 2", "2026-01-01"),
  node("COLLECTION", "EXP1", "Series 1", "2025-01-01"),
];
const byName: NavigationSort = { by: "name", direction: "asc" };
const changed: NavigationSort = { by: "changed", direction: "desc" };
const created: NavigationSort = { by: "created", direction: "desc" };
const all = { text: "", limit: 50 };
const codes = (query: Parameters<typeof selectNavigationChildren>[1]) =>
  selectNavigationChildren(children, query).nodes.map(({ code }) => code);

describe("selectNavigationChildren", () => {
  it("keeps entries with a match below them", () => {
    const [run, , , series] = children;
    const { nodes, total } = selectNavigationChildren(
      children,
      { ...all, sort: byName, text: "run 10" },
      (node) => (node.code === series.code ? [run] : []),
    );
    expect(total).toBe(2);
    expect(
      nodes.map(({ code, hasMatchesBelow }) => [code, hasMatchesBelow]),
    ).toEqual([
      ["EXP2", true],
      ["ENTRY1", false],
    ]);
  });

  it("believes an entry that already knows whether something is below it", () => {
    const [run] = children;
    const known = [true, false].map((hasMatchesBelow, i) => ({
      ...node("COLLECTION", `C${i}`, null, "2026-01-01"),
      hasMatchesBelow,
    }));
    const { nodes } = selectNavigationChildren(
      known,
      { ...all, sort: byName, text: "run 10" },
      () => [run],
    );
    expect(nodes.map(({ code }) => code)).toEqual(["C0"]);
  });

  it("sorts numbers in names by value, and by code without a name", () => {
    expect(codes({ ...all, sort: byName })).toEqual([
      "EXP1",
      "EXP2",
      "ENTRY3",
      "ENTRY2",
      "ENTRY1",
    ]);
  });

  it("sorts by date, collections before objects", () => {
    expect(codes({ ...all, sort: changed })).toEqual([
      "EXP2",
      "EXP1",
      "ENTRY1",
      "ENTRY2",
      "ENTRY3",
    ]);
    expect(codes({ ...all, sort: created })).toEqual([
      "EXP2",
      "EXP1",
      "ENTRY2",
      "ENTRY3",
      "ENTRY1",
    ]);
  });

  it("reverses every kind of entry", () => {
    expect(
      codes({ ...all, sort: { by: "created", direction: "asc" } }),
    ).toEqual(["EXP1", "EXP2", "ENTRY1", "ENTRY3", "ENTRY2"]);
    expect(codes({ ...all, sort: { by: "name", direction: "desc" } })).toEqual([
      "EXP2",
      "EXP1",
      "ENTRY1",
      "ENTRY2",
      "ENTRY3",
    ]);
  });

  it("keeps entries of the same date from A to Z in both directions", () => {
    const sameDate = ["B", "A"].map((code) =>
      node("OBJECT", code, null, "2026-01-01"),
    );
    for (const direction of ["asc", "desc"] as const) {
      const { nodes } = selectNavigationChildren(sameDate, {
        ...all,
        sort: { by: "created", direction },
      });
      expect(nodes.map(({ code }) => code)).toEqual(["A", "B"]);
    }
  });

  it("finds part of the name or code in any case", () => {
    expect(codes({ ...all, sort: byName, text: " run " })).toHaveLength(2);
    expect(codes({ ...all, sort: byName, text: "entry3" })).toEqual(["ENTRY3"]);
  });

  it("counts the matches beyond the limit", () => {
    const result = selectNavigationChildren(children, {
      sort: byName,
      text: "",
      limit: 2,
    });
    expect(result.nodes).toHaveLength(2);
    expect(result.total).toBe(5);
  });
});
