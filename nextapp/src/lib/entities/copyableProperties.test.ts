import { describe, expect, it } from "vitest";

import {
  objectDetailAssignments,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { referenceSampleType } from "@/lib/mocks/objectTypes/referenceSample";
import { opticalSpectroscopyType } from "@/lib/mocks/objectTypes/opticalSpectroscopy";
import { copyableProperties } from "./copyableProperties";

describe("copyableProperties", () => {
  const copied = copyableProperties(
    objectDetailAssignments,
    objectDetailMock.properties,
  );

  it("copies values, also those without an editor", () => {
    for (const code of ["SAMPLE_NAME", "SHELL_MATERIALS"]) {
      const key = `QUANTUM_DOT_SAMPLE.${code}`;
      expect(copied[key]).toEqual(objectDetailMock.properties[key]);
      expect(copied[key]).toBeDefined();
    }
  });

  it("leaves out computed and hidden values", () => {
    expect(copied).not.toHaveProperty(["QUANTUM_DOT_SAMPLE.BAND_GAP_EV"]);
    expect(copied).not.toHaveProperty(["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"]);
  });

  it("copies a value only a script may write if openBIS demands it", () => {
    const [managed] = opticalSpectroscopyType.assignments.filter(
      ({ plugin, mandatory }) =>
        plugin?.type === "MANAGED_PROPERTY" && mandatory,
    );
    const properties = { [managed.propertyType.code]: "{}" };
    expect(copyableProperties([managed], properties)).toEqual(properties);
    const optional = { ...managed, mandatory: false };
    expect(copyableProperties([optional], properties)).toEqual({});
  });

  it("leaves out unique values and comments", () => {
    const [values] = Object.values(referenceSampleType.values);
    const all = {
      ...values,
      "REFERENCE_SAMPLE.LOT_NUMBER": "LOT-1",
      XMLCOMMENTS: "<root/>",
    };
    const result = copyableProperties(referenceSampleType.assignments, all);
    expect(result).not.toHaveProperty(["REFERENCE_SAMPLE.LOT_NUMBER"]);
    expect(result).not.toHaveProperty(["XMLCOMMENTS"]);
    expect(Object.keys(result).length).toBeGreaterThan(3);
  });
});
