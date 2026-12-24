import { allObjectsFlat } from "../mockCollectionObjects";
import {
  specialCaseValues,
  objectDetailAssignments,
} from "../mockObjectDetail";
import { mockReferenceObjects } from "../mockObjectReferences";
import {
  mockPropertyTypes,
  propertyInvalidValues,
  quantumDotValues,
  quantumDotValuesPartial,
} from "../mockPropertyTypes";
import type { MockObjectType } from "./MockObjectType";

const FULLY_FILLED = "QD_B1_001";

/** The original object type of the mocks; every data type at least once. */
export const quantumDotType: MockObjectType = {
  code: "QUANTUM_DOT_SAMPLE",
  description: "Colloidal semiconductor quantum dots from one synthesis run.",
  field: "Nanomaterials",
  assignments: objectDetailAssignments,
  values: Object.fromEntries(
    allObjectsFlat
      .filter((object) => object.objectType === "QUANTUM_DOT_SAMPLE")
      .map((object) => [
        object.code,
        object.code === FULLY_FILLED
          ? { ...quantumDotValues, ...specialCaseValues }
          : {
              ...quantumDotValuesPartial,
              [mockPropertyTypes.SAMPLE_NAME.code]: object.code,
            },
      ]),
  ),
  invalidValues: propertyInvalidValues,
  referenceObjects: mockReferenceObjects,
};
