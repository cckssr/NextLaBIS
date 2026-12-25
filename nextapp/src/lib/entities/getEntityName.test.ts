import { describe, expect, it } from "vitest";

import { elnEntry2010Type } from "@/lib/mocks/objectTypes/elnEntry2010";
import { instrumentsType } from "@/lib/mocks/objectTypes/instruments";
import { quantumDotType } from "@/lib/mocks/objectTypes/quantumDot";
import { getEntityName } from "./getEntityName";

describe("getEntityName", () => {
  it("reads NAME (openBIS 7)", () => {
    expect(
      getEntityName(
        instrumentsType.assignments,
        instrumentsType.values.SQUID_01,
      ),
    ).toBe("7 T SQUID magnetometer");
  });

  it("prefers $NAME (openBIS 20.10) to the lab's own NAME", () => {
    const { assignments } = elnEntry2010Type;
    expect(getEntityName(assignments, { $NAME: "Entry", NAME: "Lab" })).toBe(
      "Entry",
    );
    expect(getEntityName(assignments, { NAME: "Lab" })).toBeNull();
  });

  it("is null without a value or without a name property", () => {
    const { assignments } = instrumentsType;
    expect(getEntityName(assignments, {})).toBeNull();
    expect(getEntityName(assignments, { NAME: null })).toBeNull();
    expect(getEntityName(assignments, { NAME: "  " })).toBeNull();
    expect(getEntityName(quantumDotType.assignments, { NAME: "x" })).toBeNull();
    expect(getEntityName([], { NAME: "x" })).toBeNull();
  });
});
