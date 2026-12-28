import { afterEach, describe, expect, it } from "vitest";

import { changedParents } from "@/lib/mocks/createdEntities";
import { getMockObjects } from "@/lib/mocks/mockEntities";
import { getNavigationPathMock } from "@/lib/navigation/mockProvider";
import { saveObjectMock, searchObjectsMock } from "./linkProvider";
import { getObjectOverviewMock } from "./mockProvider";

const idOf = (code: string) =>
  getMockObjects().find((o) => o.code === code)!.permId;

function codesOf(code: string, relation: "parents" | "children") {
  const overview = getObjectOverviewMock(idOf(code))!;
  return overview[relation].map((object) => object.code);
}

afterEach(() => {
  changedParents.clear();
});

describe("saveObjectMock", () => {
  it("shows a changed link at both ends", () => {
    const result = saveObjectMock(idOf("QD_HS_002"), {
      parents: { add: [idOf("QD_MO_XRD_001")], remove: [idOf("QD_B1_001")] },
    });
    expect(result).toEqual({ ok: true });
    expect(codesOf("QD_HS_002", "parents")).toEqual([
      "QD_HS_004",
      "QD_MO_XRD_001",
    ]);
    expect(codesOf("QD_MO_XRD_001", "children")).toContain("QD_HS_002");
    expect(codesOf("QD_B1_001", "children")).toEqual([]);
  });

  it("moves the object in the tree", () => {
    const pathOf = (code: string) =>
      getNavigationPathMock("OBJECT", idOf(code)).map((node) => node.code);
    expect(pathOf("QD_MO_TEM_001")).toContain("QD_MO_XRD_001");
    saveObjectMock(idOf("QD_MO_XRD_001"), {
      children: { add: [], remove: [idOf("QD_MO_TEM_001")] },
    });
    expect(pathOf("QD_MO_TEM_001")).not.toContain("QD_MO_XRD_001");
  });

  it.each([
    // Its child, and a child of its child.
    ["PRECURSOR_017", "QD_B1_001"],
    ["PRECURSOR_017", "QD_HS_002"],
    ["QD_HS_002", "QD_HS_002"],
  ])("allows no circle: %s below %s", (code, parent) => {
    const result = saveObjectMock(idOf(code), {
      parents: { add: [idOf(parent)], remove: [] },
    });
    expect(result).toMatchObject({ ok: false });
    expect(changedParents.size).toBe(0);
  });

  it("turns a link around in one change", () => {
    const parent = [idOf("QD_MO_XRD_001")];
    expect(
      saveObjectMock(idOf("QD_MO_TEM_001"), {
        parents: { add: [], remove: parent },
        children: { add: parent, remove: [] },
      }),
    ).toEqual({ ok: true });
    expect(codesOf("QD_MO_XRD_001", "parents")).toEqual(["QD_MO_TEM_001"]);
  });

  it("keeps the links of frozen objects, at both ends", () => {
    const noise = [idOf("QD_EC_NOISE")];
    expect(
      saveObjectMock(idOf("QD_EC_TRANSISTOR_001"), {
        children: { add: [], remove: noise },
      }),
    ).toMatchObject({ formError: expect.stringContaining("QD_EC_NOISE") });
    expect(
      saveObjectMock(idOf("QD_MO_TEM_001"), {
        parents: { add: [idOf("QD_MO_AFM_001")], remove: [] },
      }),
    ).toMatchObject({ formError: expect.stringContaining("QD_MO_AFM_001") });
  });
});

describe("searchObjectsMock", () => {
  it("finds every word anywhere, and codes that start with it first", () => {
    const found = searchObjectsMock({ text: "qd_mo_x", relation: "parents" });
    expect(found[0].code).toBe("QD_MO_XRD_001");
    const byType = searchObjectsMock({
      text: "001 xrd",
      relation: "parents",
    });
    expect(byType.map(({ code }) => code)).toContain("QD_MO_XRD_001");
  });

  it("finds only objects of one type, also frozen ones", () => {
    const found = searchObjectsMock({
      text: "",
      objectTypeCode: "PRECURSOR_SOLUTION",
    });
    expect(new Set(found.map((o) => o.objectTypeCode))).toEqual(
      new Set(["PRECURSOR_SOLUTION"]),
    );
    expect(searchObjectsMock({ text: "QD_EC_NOISE" })).toHaveLength(1);
  });

  it("leaves out objects that are frozen for the relation only", () => {
    const codes = (relation: "parents" | "children") =>
      searchObjectsMock({ text: "QD_EC_NOISE", relation }).map((o) => o.code);
    expect(codes("parents")).toEqual(["QD_EC_NOISE"]);
    expect(codes("children")).toEqual([]);
  });
});
