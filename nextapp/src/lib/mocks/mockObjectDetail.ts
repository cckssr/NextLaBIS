/**
 * Objects loaded with their property values, and the assignments behind the
 * cases a form must not get wrong: values computed by openBIS, lists, codes
 * with a dot and frozen objects.
 */
import type { OpenbisObjectDetail } from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { qd_batch_001_objects } from "./mockCollectionObjects";
import {
  coreMaterialTerms,
  propertyInvalidValues,
  quantumDotAssignments,
  quantumDotValues,
} from "./mockPropertyTypes";

/** Assignments with special handling in forms, to add to a type's own. */
export const specialCaseAssignments = [
  {
    propertyType: {
      code: "BAND_GAP_EV",
      label: "Band gap (eV)",
      description: "Computed by openBIS from the emission wavelength.",
      dataType: "REAL",
    },
    mandatory: false,
    section: "Optical properties",
    ordinal: 24,
    showInEditView: true,
    plugin: { name: "BAND_GAP_FROM_WAVELENGTH", type: "DYNAMIC_PROPERTY" },
  },
  {
    propertyType: {
      code: "SHELL_MATERIALS",
      label: "Shell materials",
      dataType: "CONTROLLEDVOCABULARY",
      multiValue: true,
      vocabularyTerms: coreMaterialTerms,
    },
    mandatory: false,
    section: "Composition",
    ordinal: 25,
    showInEditView: true,
  },
  {
    propertyType: {
      code: "TEM.OPERATOR",
      label: "TEM operator",
      description: "Property codes may contain dots.",
      dataType: "VARCHAR",
    },
    mandatory: false,
    section: "Measurement",
    ordinal: 26,
    showInEditView: true,
  },
] satisfies PropertyAssignment[];

/** Values of `specialCaseAssignments`. */
export const specialCaseValues: RawPropertyValues = {
  BAND_GAP_EV: "2.08",
  SHELL_MATERIALS: ["CDSE", "PBS"],
  "TEM.OPERATOR": "A. Example",
};

/** Every assignment of the detail mocks below, by ordinal. */
export const objectDetailAssignments: PropertyAssignment[] = [
  ...quantumDotAssignments,
  ...specialCaseAssignments,
];

/** A filled object, including the special cases. */
export const objectDetailMock: OpenbisObjectDetail = {
  ...qd_batch_001_objects[0],
  properties: { ...quantumDotValues, ...specialCaseValues },
};

/** The same object with stored values that do not parse. */
export const objectDetailInvalidMock: OpenbisObjectDetail = {
  ...objectDetailMock,
  properties: { ...objectDetailMock.properties, ...propertyInvalidValues },
};

/** A frozen object: openBIS rejects every change to it. */
export const objectDetailFrozenMock: OpenbisObjectDetail = {
  ...objectDetailMock,
  frozen: true,
};
