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
      code: "QUANTUM_DOT_SAMPLE.BAND_GAP_EV",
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
      code: "QUANTUM_DOT_SAMPLE.SHELL_MATERIALS",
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
      code: "QUANTUM_DOT_SAMPLE.TEM_OPERATOR",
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
  "QUANTUM_DOT_SAMPLE.BAND_GAP_EV": "2.08",
  "QUANTUM_DOT_SAMPLE.SHELL_MATERIALS": ["CDSE", "PBS"],
  "QUANTUM_DOT_SAMPLE.TEM_OPERATOR": "A. Example",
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

/** A type with 104 properties (4 copies of the type above) and its values. */
export const manyPropertiesMock = {
  assignments: [1, 2, 3, 4].flatMap((copy) =>
    objectDetailAssignments.map(
      (assignment): PropertyAssignment => ({
        ...assignment,
        propertyType: {
          ...assignment.propertyType,
          code: `${assignment.propertyType.code}_${copy}`,
          label: `${assignment.propertyType.label} ${copy}`,
        },
        section: `${assignment.section} ${copy}`,
        ordinal: copy * 100 + assignment.ordinal,
      }),
    ),
  ),
  properties: Object.fromEntries(
    [1, 2, 3, 4].flatMap((copy) =>
      Object.entries(objectDetailMock.properties).map(([code, value]) => [
        `${code}_${copy}`,
        value,
      ]),
    ),
  ) as RawPropertyValues,
};
