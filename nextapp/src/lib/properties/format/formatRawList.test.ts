import { describe, expect, it } from "vitest";

import { formatRawList, RAW_LIST_LIMIT } from "./formatRawList";
import type { PropertyTypeDefinition } from "../model";

const reals: PropertyTypeDefinition = {
  code: "PEAKS",
  label: "Peaks",
  dataType: "ARRAY_REAL",
};

describe("formatRawList", () => {
  it.each([undefined, null, "", []])("treats %j as unset", (raw) => {
    expect(formatRawList(reals, raw)).toBeNull();
  });

  it("joins text and native entries as stored", () => {
    expect(formatRawList(reals, ["412.50", "587.1"])).toBe("412.50, 587.1");
    expect(formatRawList(reals, [412.5, 587.1])).toBe("412.5, 587.1");
  });

  it("keeps the lists of a multi-value array apart", () => {
    expect(
      formatRawList({ ...reals, multiValue: true }, [
        [1, 2],
        [3, 4],
      ]),
    ).toBe("[1, 2], [3, 4]");
  });

  it("shows term labels, and the code of an unknown term", () => {
    expect(
      formatRawList(
        {
          code: "SHELL",
          label: "Shell",
          dataType: "CONTROLLEDVOCABULARY",
          multiValue: true,
          vocabularyTerms: [{ code: "CDSE", label: "CdSe" }],
        },
        ["CDSE", "GONE"],
      ),
    ).toBe("CdSe, GONE");
  });

  it("cuts long arrays and says how much is missing", () => {
    const raw = Array.from({ length: RAW_LIST_LIMIT + 7 }, (_, i) => i);
    expect(formatRawList(reals, raw)).toMatch(/49, … \(7 more\)$/);
  });
});
