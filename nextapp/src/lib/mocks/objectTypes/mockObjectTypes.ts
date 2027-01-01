/**
 * Every object type of the mocks, with assignments and property values.
 * Together they cover each data type and assignment variant at least once
 * (checked by `mockObjectTypes.test.ts`).
 */
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import { mockReferenceObjects } from "../mockObjectReferences";
import { elnEntry2010Type } from "./elnEntry2010";
import { electricalCharacterizationType } from "./electricalCharacterization";
import { instrumentsType } from "./instruments";
import { magnetometryType } from "./magnetometry";
import { microscopyType } from "./microscopy";
import type { MockObjectType } from "./MockObjectType";
import { opticalSpectroscopyType } from "./opticalSpectroscopy";
import { quantumDotType } from "./quantumDot";
import { referenceSampleType } from "./referenceSample";
import { scintillationType } from "./scintillation";
import { tensileTestType } from "./tensileTest";
import { thermalAnalysisType } from "./thermalAnalysis";
import { thermographyType } from "./thermography";
import { xrayDiffractionType } from "./xrayDiffraction";

export const mockObjectTypes: readonly MockObjectType[] = [
  quantumDotType,
  opticalSpectroscopyType,
  electricalCharacterizationType,
  microscopyType,
  xrayDiffractionType,
  thermalAnalysisType,
  tensileTestType,
  magnetometryType,
  scintillationType,
  thermographyType,
  referenceSampleType,
  instrumentsType,
  elnEntry2010Type,
];

/** The mock object type with this code, if any. */
export function findMockObjectType(code: string): MockObjectType | undefined {
  return mockObjectTypes.find((type) => type.code === code);
}

/** Every object OBJECT properties of the mocks can reference, once each. */
export const allMockReferenceObjects: ObjectReferenceOption[] = [
  ...new Map(
    [
      ...mockReferenceObjects,
      ...mockObjectTypes.flatMap((type) => type.referenceObjects ?? []),
    ].map((object) => [object.permId, object]),
  ).values(),
];
