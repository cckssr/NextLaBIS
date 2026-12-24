import {
  materialReferenceInvalidValues,
  materialReferenceLongValues,
  materialReferenceValues,
} from "../mockObjectReferences";
import { quantumDotValuesNew } from "../mockPropertyTypes";
import { instrumentsType } from "../objectTypes/instruments";
import { quantumDotType } from "../objectTypes/quantumDot";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

export const materialCases = {
  /** A material reference. */
  typical: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", {
    raw: materialReferenceValues["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"],
  }),
  /** Unset. */
  empty: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", {
    raw: quantumDotValuesNew["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"],
  }),
  /** Mandatory, with description and a long label. */
  mandatoryLongLabel: fieldCase(
    instrumentsType,
    "INSTRUMENT.REFERENCE_MATERIAL",
    { object: "SPECTROMETER_02" },
  ),
  /** A stored value that is not `CODE (TYPE)`. */
  invalid: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", {
    raw: materialReferenceInvalidValues["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"],
  }),
  /** A very long code and type. */
  longValue: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", {
    raw: materialReferenceLongValues["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"],
  }),
} satisfies Record<string, PropertyFieldCase>;
