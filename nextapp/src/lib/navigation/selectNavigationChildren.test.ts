import { describe, expect, it } from "vitest";

import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import type { NavigationNode } from "./model";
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
const all = { text: "", limit: 50 };
const codes = (query: Parameters<typeof selectNavigationChildren>[1]) =>
  selectNavigationChildren(children, query).nodes.map(({ code }) => code);

describe("selectNavigationChildren", () => {
  it("keeps entries with a match below them", () => {
    const [run, , , series] = children;
    const { nodes, total } = selectNavigationChildren(
      children,
      { ...all, sort: "name", text: "run 10" },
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

  it("sorts numbers in names by value, and by code without a name", () => {
    expect(codes({ ...all, sort: "name" })).toEqual([
      "EXP1",
      "EXP2",
      "ENTRY3",
      "ENTRY2",
      "ENTRY1",
    ]);
  });

  it("sorts only objects by date, newest first", () => {
    expect(codes({ ...all, sort: "changed" })).toEqual([
      "EXP1",
      "EXP2",
      "ENTRY1",
      "ENTRY2",
      "ENTRY3",
    ]);
    expect(codes({ ...all, sort: "created" })).toEqual([
      "EXP1",
      "EXP2",
      "ENTRY2",
      "ENTRY3",
      "ENTRY1",
    ]);
  });

  it("finds part of the name or code in any case", () => {
    expect(codes({ ...all, sort: "name", text: " run " })).toHaveLength(2);
    expect(codes({ ...all, sort: "name", text: "entry3" })).toEqual(["ENTRY3"]);
  });

  it("counts the matches beyond the limit", () => {
    const result = selectNavigationChildren(children, {
      sort: "name",
      text: "",
      limit: 2,
    });
    expect(result.nodes).toHaveLength(2);
    expect(result.total).toBe(5);
  });
});
