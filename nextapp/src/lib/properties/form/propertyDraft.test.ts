import { describe, expect, it } from "vitest";

import { DRAFT_MAX_AGE_MS } from "@/lib/drafts/draftAge";
import {
  objectDetailAssignments as assignments,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { magnetometryType } from "@/lib/mocks/objectTypes/magnetometry";
import { propertyFieldKey } from "./formValues";
import {
  parsePropertyDraft,
  planDraftRestore,
  PROPERTY_DRAFT_VERSION,
  toDraftEntries,
  type PropertyDraft,
  type PropertyDraftEntries,
} from "./propertyDraft";

const stored = objectDetailMock.properties;
const NOW = Date.parse("2026-03-01T12:00:00Z");

function draftOf(properties: PropertyDraftEntries, savedAt = NOW) {
  const draft: PropertyDraft = {
    version: PROPERTY_DRAFT_VERSION,
    savedAt,
    properties,
  };
  return draft;
}

describe("toDraftEntries", () => {
  it("is null without changes", () => {
    expect(toDraftEntries(assignments, stored, {}, {})).toBeNull();
  });

  it("keeps the change with its base, also when unsetting", () => {
    expect(
      toDraftEntries(
        assignments,
        stored,
        {
          "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "93",
          "QUANTUM_DOT_SAMPLE.TEM_OPERATOR": null,
        },
        {},
      ),
    ).toEqual({
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": {
        dataType: "INTEGER",
        base: "92",
        value: "93",
      },
      "QUANTUM_DOT_SAMPLE.TEM_OPERATOR": {
        dataType: "VARCHAR",
        base: "A. Example",
        value: null,
      },
    });
  });

  it("keeps the object behind a new reference", () => {
    const code = "QUANTUM_DOT_SAMPLE.PRECURSOR";
    const object = {
      permId: "20260101120000000-1",
      identifier: "/LAB/A/P1",
      code: "P1",
      objectTypeCode: "PRECURSOR_SOLUTION",
    };
    const entries = (value: string) =>
      toDraftEntries(assignments, {}, { [code]: value }, {}, [object]);
    expect(entries(object.permId)?.[code].objects).toEqual([object]);
    expect(entries("20260101120000000-2")?.[code]).not.toHaveProperty(
      "objects",
    );
  });

  it("keeps the new objects of a multi-value property", () => {
    const code = "MAGNETOMETRY.MEASURED_OBJECTS";
    const object = {
      permId: "20260101120000000-1",
      identifier: "/LAB/A/Q1",
      code: "Q1",
      objectTypeCode: "QUANTUM_DOT_SAMPLE",
    };
    const value = ["20250101120000000-9", object.permId];
    expect(
      toDraftEntries(magnetometryType.assignments, {}, { [code]: value }, {}, [
        object,
      ])?.[code],
    ).toEqual({
      dataType: "OBJECT",
      multiValue: true,
      base: null,
      value,
      objects: [object],
    });
  });

  it("keeps input that does not parse", () => {
    const input = { text: "{", error: "Unexpected end" };
    expect(
      toDraftEntries(
        assignments,
        {},
        {},
        {
          [propertyFieldKey("QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS")]: input,
        },
      ),
    ).toEqual({
      "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS": {
        dataType: "JSON",
        base: null,
        value: null,
        input,
      },
    });
  });
});

describe("parsePropertyDraft", () => {
  it("accepts a draft of this version", () => {
    const draft = draftOf({});
    expect(parsePropertyDraft(draft, NOW)).toBe(draft);
  });

  it.each([
    undefined,
    null,
    "text",
    {},
    { ...draftOf({}), version: 99 },
    { ...draftOf({}), properties: null },
    draftOf({}, NOW - DRAFT_MAX_AGE_MS - 1),
  ])("ignores %j", (value) => {
    expect(parsePropertyDraft(value, NOW)).toBeNull();
  });
});

describe("planDraftRestore", () => {
  const score = { dataType: "INTEGER", base: "92", value: "93" } as const;

  it("drops one value for a property that has several now", () => {
    const code = "QUANTUM_DOT_SAMPLE.SHELL_MATERIALS";
    const plan = planDraftRestore(
      assignments,
      stored,
      draftOf({
        [code]: { dataType: "CONTROLLEDVOCABULARY", base: null, value: "CDSE" },
      }),
    );
    expect(plan?.restore).toEqual({});
    expect(plan?.dropped).toMatchObject([{ text: "CDSE" }]);
  });

  it("restores a change whose base is still stored", () => {
    expect(
      planDraftRestore(
        assignments,
        stored,
        draftOf({ "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score }),
      ),
    ).toEqual({
      restore: { "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score },
      conflicts: [],
      dropped: [],
    });
  });

  it("does not take another notation for a change", () => {
    const plan = planDraftRestore(
      assignments,
      { ...stored, "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": 92 },
      draftOf({ "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score }),
    );
    expect(plan?.conflicts).toEqual([]);
  });

  it("reports a value changed in openBIS since", () => {
    const plan = planDraftRestore(
      assignments,
      { ...stored, "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "50" },
      draftOf({ "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score }),
    );
    expect(plan?.conflicts).toEqual(["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"]);
    expect(plan?.restore).toHaveProperty("QUANTUM_DOT_SAMPLE.QUALITY_SCORE");
  });

  it("is null when the change was already saved", () => {
    expect(
      planDraftRestore(
        assignments,
        { ...stored, "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": 93 },
        draftOf({ "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score }),
      ),
    ).toBeNull();
  });

  it("keeps input that does not parse, although the value is unchanged", () => {
    const input = { text: "9x", error: "Not a number" };
    const plan = planDraftRestore(
      assignments,
      stored,
      draftOf({
        "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": { ...score, value: "92", input },
      }),
    );
    expect(plan?.restore["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"].input).toEqual(
      input,
    );
  });

  it("drops properties that are gone, retyped or locked", () => {
    const text = { dataType: "VARCHAR", base: null, value: "x" } as const;
    const plan = planDraftRestore(
      assignments,
      stored,
      draftOf({
        GONE: text,
        "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": text,
        "QUANTUM_DOT_SAMPLE.BAND_GAP_EV": {
          dataType: "REAL",
          base: "2.08",
          value: null,
        },
      }),
    );
    expect(plan).toEqual({
      restore: {},
      conflicts: [],
      dropped: [
        { label: "GONE", text: "x" },
        { label: "Quality score", text: "x" },
        { label: "Band gap (eV)", text: "(emptied)" },
      ],
    });
  });

  it("drops everything for a frozen entity", () => {
    const plan = planDraftRestore(
      assignments,
      stored,
      draftOf({ "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": score }),
      { frozen: true },
    );
    expect(plan?.restore).toEqual({});
    expect(plan?.dropped).toEqual([{ label: "Quality score", text: "93" }]);
  });
});
