import {
  objectReferenceByIdentifier,
  objectReferenceInvalidNativeValues,
  objectReferenceInvalidValues,
  objectReferenceLongValues,
  objectReferenceUnresolvedValues,
  objectReferenceValues,
  objectReferenceWrongTypeValues,
} from "../mockObjectReferences";
import { quantumDotValuesNew } from "../mockPropertyTypes";
import { opticalSpectroscopyType } from "../objectTypes/opticalSpectroscopy";
import { quantumDotType } from "../objectTypes/quantumDot";
import { tensileTestType } from "../objectTypes/tensileTest";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

export const objectCases = {
  /** Optional, referenced by permId. */
  typical: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** Referenced by identifier, as older data does. */
  byIdentifier: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceByIdentifier["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** Optional and unset. */
  empty: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: quantumDotValuesNew["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** Mandatory and unset. */
  mandatoryEmpty: fieldCase(tensileTestType, "TENSILE_TEST.LINK_TESTPIECE", {
    raw: undefined,
  }),
  /** Mandatory, filled. */
  mandatory: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION",
    { object: "QD_OP_FL_001" },
  ),
  /** A long property label, mandatory. */
  longLabel: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION",
    { object: "QD_OP_ABS_001" },
  ),
  /** Computed by openBIS, so locked. */
  locked: fieldCase(opticalSpectroscopyType, "OPTICAL_SPECTROSCOPY.PRECURSOR", {
    object: "QD_OP_PL_TEMP",
  }),
  /** Locked and unset. */
  lockedEmpty: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.PRECURSOR",
    { object: "QD_OP_RAMAN" },
  ),
  /** Any object type is allowed; unset. */
  anyType: fieldCase(
    tensileTestType,
    "TENSILE_TEST.LINK_LABORATORYCONDITIONS",
    { raw: undefined },
  ),
  /** Long code, name and identifier. */
  longValue: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceLongValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** The referenced object is gone or not visible. */
  unresolved: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceUnresolvedValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** The referenced object has another type. */
  wrongType: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceWrongTypeValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** A stored value that is no reference. */
  invalid: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceInvalidValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
  /** A number instead of a reference. */
  nativeValue: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.PRECURSOR", {
    raw: objectReferenceInvalidNativeValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  }),
} satisfies Record<string, PropertyFieldCase>;
