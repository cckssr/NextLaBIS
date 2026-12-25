import { describe, expect, it } from "vitest";

import { cellText, filterRows, sortRows } from "./tableRows";

const rows = [
  { code: "QD_10", size: 9, ready: true, day: "2026-02-01", dayText: "Feb 1" },
  {
    code: "qd_2",
    size: 10,
    ready: false,
    day: "2026-01-15",
    dayText: "Jan 15",
  },
  { code: "QD_1", size: 9, ready: true, day: "2025-12-24", dayText: "Dec 24" },
];
const columns = [
  { key: "code" },
  { key: "ready" },
  { key: "day", displayKey: "dayText" },
];
const codes = (list: typeof rows) => list.map(({ code }) => code);

describe("cellText", () => {
  it("spells out booleans", () => {
    expect(cellText(rows[0], { key: "ready" })).toBe("Yes");
    expect(cellText(rows[1], { key: "ready" })).toBe("No");
  });

  it("prefers the display value", () => {
    expect(cellText(rows[0], columns[2])).toBe("Feb 1");
  });
});

describe("filterRows", () => {
  it("keeps all rows without a search text", () => {
    expect(codes(filterRows(rows, "  ", columns))).toEqual(codes(rows));
  });

  it("ignores case and surrounding spaces", () => {
    expect(codes(filterRows(rows, " QD_2 ", columns))).toEqual(["qd_2"]);
  });

  it("searches what the cells show, not the value behind it", () => {
    expect(codes(filterRows(rows, "jan", columns))).toEqual(["qd_2"]);
    expect(filterRows(rows, "2026-01", columns)).toEqual([]);
    expect(codes(filterRows(rows, "yes", columns))).toEqual(["QD_10", "QD_1"]);
  });

  it("searches only the given columns", () => {
    expect(filterRows(rows, "10", [{ key: "day" }])).toEqual([]);
  });
});

describe("sortRows", () => {
  it("sorts numbers within text by value, in upper and lower case", () => {
    expect(codes(sortRows(rows, "code"))).toEqual(["QD_1", "qd_2", "QD_10"]);
    expect(codes(sortRows(rows, "code", true))).toEqual([
      "QD_10",
      "qd_2",
      "QD_1",
    ]);
  });

  it("keeps the order of equal values in both directions", () => {
    expect(codes(sortRows(rows, "size"))).toEqual(["QD_10", "QD_1", "qd_2"]);
    expect(codes(sortRows(rows, "size", true))).toEqual([
      "qd_2",
      "QD_10",
      "QD_1",
    ]);
  });

  it("puts false before true", () => {
    expect(codes(sortRows(rows, "ready"))[0]).toBe("qd_2");
  });

  it("does not change the given rows", () => {
    const before = codes(rows);
    sortRows(rows, "code");
    expect(codes(rows)).toEqual(before);
  });
});
