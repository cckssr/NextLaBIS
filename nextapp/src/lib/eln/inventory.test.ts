import { describe, expect, it } from "vitest";

import {
  getSpaceUse,
  isFixedSpace,
  planSpaceUse,
  withoutSpace,
  type ElnSettings,
} from "./inventory";

const entry = (
  values: ElnSettings["values"],
  group = "",
  id = `1-${group}`,
): ElnSettings => ({ id, group, values });

const codes = ["LAB", "LAB_METHODS", "METHODS", "STOCK"];

describe("planSpaceUse", () => {
  it("keeps everything else in the settings", () => {
    const saved = entry({
      mainMenu: { showStock: false },
      inventorySpaces: ["METHODS", "STOCK"],
      inventorySpacesReadOnly: ["SAFETY"],
    });
    expect(
      planSpaceUse([saved], codes, "STOCK", "INVENTORY_READ_ONLY"),
    ).toEqual([
      entry({
        mainMenu: { showStock: false },
        inventorySpaces: ["METHODS"],
        inventorySpacesReadOnly: ["SAFETY", "STOCK"],
      }),
    ]);
    expect(planSpaceUse([saved], codes, "STOCK", "INVENTORY")).toEqual([]);
  });

  it("keeps the spaces that were in the inventory only by default", () => {
    const [changed] = planSpaceUse([entry({})], codes, "LAB", "INVENTORY")!;
    const useOf = getSpaceUse([changed]);
    expect(codes.map(useOf)).toEqual([
      "INVENTORY",
      "INVENTORY",
      "INVENTORY",
      "NOTEBOOK",
    ]);
    expect(useOf("PUBLICATIONS")).toBe("INVENTORY_READ_ONLY");
  });

  it("uses the settings of a group only if they have lists", () => {
    const general = entry({ inventorySpaces: [], inventorySpacesReadOnly: [] });
    const group = entry({ inventorySpaces: ["LAB_METHODS"] }, "LAB");
    const changedIds = (...settings: ElnSettings[]) =>
      planSpaceUse(settings, codes, "LAB_X", "INVENTORY")?.map(({ id }) => id);
    expect(changedIds(general, group)).toEqual(["1-LAB"]);
    expect(changedIds(general, entry({}, "LAB"))).toEqual(["1-"]);
  });

  it("changes nothing that it cannot read", () => {
    expect(planSpaceUse([entry(null)], codes, "LAB", "INVENTORY")).toBeNull();
    expect(planSpaceUse([], codes, "LAB", "INVENTORY")).toBeNull();
  });
});

it("removes a space only from lists that exist", () => {
  const saved = entry({ inventorySpaces: ["STOCK", "LAB"] });
  expect(withoutSpace([saved, entry({}, "LAB")], "LAB")).toEqual([
    entry({ inventorySpaces: ["STOCK"] }),
  ]);
  expect(withoutSpace([saved], "OTHER")).toEqual([]);
});

it("knows the spaces of the ELN, also those of a group", () => {
  const settings = [entry({}), entry({}, "LAB")];
  expect(
    ["METHODS", "LAB_METHODS", "MY_METHODS", "LAB"].filter((code) =>
      isFixedSpace(settings, code),
    ),
  ).toEqual(["METHODS", "LAB_METHODS"]);
});
