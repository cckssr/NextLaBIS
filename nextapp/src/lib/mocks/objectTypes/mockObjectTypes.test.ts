import { describe, expect, it } from "vitest";

import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import type {
  PropertyAssignment,
  RawPropertyValue,
} from "@/lib/properties/model";
import { objectReferenceValidator } from "@/lib/properties/codecs/objectCodecs";
import { findListError, getEntryType } from "@/lib/properties/listProperty";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { vocabularyTermValidator } from "@/lib/properties/codecs/vocabularyCodecs";

import { mockCollectionTypes } from "../collectionTypes/mockCollectionTypes";
import { mockDatasetTypes } from "../datasetTypes/mockDatasetTypes";
import { allMockCollections, allMockDatasets } from "../mockEntities";
import { allObjectsFlat } from "../mockCollectionObjects";
import type { MockObjectType } from "./MockObjectType";
import { allMockReferenceObjects, mockObjectTypes } from "./mockObjectTypes";

type TypedEntity = OpenbisObject | OpenbisCollection | OpenbisDataset;

/** The one reference the mocks leave unresolved on purpose (deleted object). */
const UNRESOLVED_PERM_ID = "20250101000000099-9999";

const allAssignments = mockObjectTypes.flatMap((type) => type.assignments);

/** Error of one stored value, or null when it parses and resolves. */
function valueError(
  assignment: PropertyAssignment,
  raw: RawPropertyValue | undefined,
): string | null {
  const { propertyType } = assignment;
  if (getEntryType(propertyType))
    return findListError(propertyType, raw, allMockReferenceObjects);
  const codec = getPropertyCodec(propertyType);
  if (!codec) return null;
  const result = codec.parse(raw ?? null);
  if (!result.ok) return result.error;
  // openBIS checks patterns on write; the mocks must respect them too
  if (
    assignment.patternType === "PATTERN" &&
    typeof result.value === "string" &&
    !new RegExp(assignment.pattern ?? "").test(result.value)
  )
    return `does not match ${assignment.pattern}`;
  if (propertyType.dataType === "CONTROLLEDVOCABULARY")
    return vocabularyTermValidator(propertyType.vocabularyTerms ?? [])(
      result.value as string | null,
    );
  if (propertyType.dataType === "OBJECT" && result.value !== UNRESOLVED_PERM_ID)
    return objectReferenceValidator(
      allMockReferenceObjects,
      propertyType.objectTypeCode,
    )(result.value as string | null);
  return null;
}

/** Every type with the entities its values may belong to. */
const typesWithEntities = [
  ...mockObjectTypes.map((type) => ({
    type,
    entities: allObjectsFlat as TypedEntity[],
  })),
  ...mockCollectionTypes.map((type) => ({
    type: type as Omit<MockObjectType, "field">,
    entities: allMockCollections as TypedEntity[],
  })),
  ...mockDatasetTypes.map((type) => ({
    type: type as Omit<MockObjectType, "field">,
    entities: allMockDatasets as TypedEntity[],
  })),
];

describe.each(typesWithEntities.map((entry) => [entry.type.code, entry]))(
  "%s",
  (_, { type, entities }) => {
    it("has unique property codes and ascending ordinals", () => {
      const codes = type.assignments.map((a) => a.propertyType.code);
      expect(new Set(codes).size).toBe(codes.length);
      const ordinals = type.assignments.map((a) => a.ordinal);
      expect(ordinals).toEqual([...ordinals].sort((a, b) => a - b));
    });

    it("keys values by entities of this type", () => {
      if (type.code === "INSTRUMENT") return; // reference targets only
      for (const code of Object.keys(type.values)) {
        const entity = entities.find((e) => e.code === code);
        expect(entity?.type.code, code).toBe(type.code);
      }
    });

    it("has a fully filled entity", () => {
      const full = Object.values(type.values).some((values) =>
        type.assignments.every(
          (a) => !isEmptyRawValue(values[a.propertyType.code]),
        ),
      );
      expect(full).toBe(true);
    });

    it("stores only values that parse and resolve", () => {
      for (const [objectCode, values] of Object.entries(type.values)) {
        for (const code of Object.keys(values))
          expect(
            type.assignments.some((a) => a.propertyType.code === code),
            `${objectCode}.${code} has no assignment`,
          ).toBe(true);
        for (const assignment of type.assignments) {
          const raw = values[assignment.propertyType.code];
          expect(
            valueError(assignment, raw),
            `${objectCode}.${assignment.propertyType.code} = ${JSON.stringify(raw)}`,
          ).toBeNull();
        }
      }
    });

    it("has invalid values that fail", () => {
      for (const [code, raw] of Object.entries(type.invalidValues ?? {})) {
        const assignment = type.assignments.find(
          (a) => a.propertyType.code === code,
        );
        expect(assignment, code).toBeDefined();
        expect(valueError(assignment!, raw), code).not.toBeNull();
      }
    });
  },
);

describe("coverage of all mock object types", () => {
  const some = (test: (a: PropertyAssignment) => boolean) =>
    allAssignments.some(test);

  it.each([
    ["mandatory", (a: PropertyAssignment) => a.mandatory],
    ["hidden in edit view", (a: PropertyAssignment) => !a.showInEditView],
    ["raw value in forms", (a: PropertyAssignment) => !!a.showRawValueInForms],
    ["pattern PATTERN", (a: PropertyAssignment) => a.patternType === "PATTERN"],
    ["pattern RANGES", (a: PropertyAssignment) => a.patternType === "RANGES"],
    ["pattern VALUES", (a: PropertyAssignment) => a.patternType === "VALUES"],
    ["unique", (a: PropertyAssignment) => !!a.unique],
    [
      "dynamic property",
      (a: PropertyAssignment) => a.plugin?.type === "DYNAMIC_PROPERTY",
    ],
    [
      "managed property",
      (a: PropertyAssignment) => a.plugin?.type === "MANAGED_PROPERTY",
    ],
    [
      "managed internally",
      (a: PropertyAssignment) => !!a.propertyType.managedInternally,
    ],
    [
      "unit in a separate field",
      (a: PropertyAssignment) => a.propertyType.code.endsWith("_UNIT"),
    ],
    [
      "internal code with $ (openBIS 20.10)",
      (a: PropertyAssignment) => a.propertyType.code.startsWith("$"),
    ],
    ["no section", (a: PropertyAssignment) => a.section === undefined],
    ["empty section", (a: PropertyAssignment) => a.section === ""],
    ["no description", (a: PropertyAssignment) => !a.propertyType.description],
    [
      "bilingual description",
      (a: PropertyAssignment) => !!a.propertyType.description?.includes(" // "),
    ],
    [
      "dotted code",
      (a: PropertyAssignment) => a.propertyType.code.includes("."),
    ],
    ["XML schema", (a: PropertyAssignment) => !!a.propertyType.schema],
    [
      "Spreadsheet widget",
      (a: PropertyAssignment) =>
        a.propertyType.metaData?.custom_widget === "Spreadsheet",
    ],
    [
      "Word Processor widget",
      (a: PropertyAssignment) =>
        a.propertyType.metaData?.custom_widget === "Word Processor",
    ],
    [
      "unrestricted OBJECT",
      (a: PropertyAssignment) =>
        a.propertyType.dataType === "OBJECT" && !a.propertyType.objectTypeCode,
    ],
    [
      "unofficial term",
      (a: PropertyAssignment) =>
        !!a.propertyType.vocabularyTerms?.some((t) => t.official === false),
    ],
    [
      "vocabulary with ≥ 25 terms",
      (a: PropertyAssignment) =>
        (a.propertyType.vocabularyTerms?.length ?? 0) >= 25,
    ],
    [
      "multi-value VARCHAR",
      (a: PropertyAssignment) =>
        !!a.propertyType.multiValue && a.propertyType.dataType === "VARCHAR",
    ],
    [
      "multi-value vocabulary",
      (a: PropertyAssignment) =>
        !!a.propertyType.multiValue &&
        a.propertyType.dataType === "CONTROLLEDVOCABULARY",
    ],
    [
      "multi-value OBJECT",
      (a: PropertyAssignment) =>
        !!a.propertyType.multiValue && a.propertyType.dataType === "OBJECT",
    ],
  ])("%s", (_, test) => {
    expect(some(test)).toBe(true);
  });

  it("uses every data type", () => {
    const used = new Set(allAssignments.map((a) => a.propertyType.dataType));
    expect([...used].sort()).toEqual(
      [
        "ARRAY_INTEGER",
        "ARRAY_REAL",
        "ARRAY_STRING",
        "ARRAY_TIMESTAMP",
        "BOOLEAN",
        "CONTROLLEDVOCABULARY",
        "DATE",
        "HYPERLINK",
        "INTEGER",
        "JSON",
        "MATERIAL",
        "MULTILINE_VARCHAR",
        "OBJECT",
        "REAL",
        "TIMESTAMP",
        "VARCHAR",
        "XML",
      ].sort(),
    );
  });

  it("gives each object type with objects a partly filled object", () => {
    for (const type of mockObjectTypes) {
      if (Object.keys(type.values).length < 2) continue;
      const partial = Object.values(type.values).some((values) =>
        type.assignments.some((a) =>
          isEmptyRawValue(values[a.propertyType.code]),
        ),
      );
      expect(partial, type.code).toBe(true);
    }
  });
});
