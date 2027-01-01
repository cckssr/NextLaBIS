/**
 * Extra vocabularies for the CONTROLLEDVOCABULARY field stories: sizes and
 * texts the quantum-dot mocks do not cover. The terms of CORE_MATERIAL and
 * STORAGE_SOLVENT live in `mockPropertyTypes.ts`.
 */
import type { VocabularyTerm } from "@/lib/properties/model";

/** Terms with descriptions, shown as option hints. */
export const instrumentTerms: VocabularyTerm[] = [
  {
    code: "TEM",
    label: "Transmission electron microscope",
    description: "Core size and shape; sample on a carbon grid.",
    official: true,
  },
  {
    code: "UV_VIS",
    label: "UV-Vis spectrometer",
    description: "Absorption spectrum, first exciton peak.",
    official: true,
  },
  {
    code: "PL_SPECTROMETER",
    label: "Photoluminescence spectrometer",
    description: "Emission peak and quantum yield (integrating sphere).",
    official: true,
  },
  {
    code: "XRD",
    label: "X-ray diffractometer",
    official: true,
  },
  {
    code: "TRPL_SETUP_2",
    label: "Time-resolved PL setup 2 (pending approval)",
    description: "Added by a user, waiting for approval by an admin.",
    official: false,
  },
];

/** Many terms: the dropdown scrolls and search matters. */
export const elementTerms: VocabularyTerm[] = [
  ["CD", "Cadmium"],
  ["SE", "Selenium"],
  ["ZN", "Zinc"],
  ["S", "Sulfur"],
  ["PB", "Lead"],
  ["IN", "Indium"],
  ["P", "Phosphorus"],
  ["CS", "Caesium"],
  ["BR", "Bromine"],
  ["CL", "Chlorine"],
  ["I", "Iodine"],
  ["CU", "Copper"],
  ["AG", "Silver"],
  ["GA", "Gallium"],
  ["AS", "Arsenic"],
  ["SI", "Silicon"],
  ["GE", "Germanium"],
  ["SN", "Tin"],
  ["HG", "Mercury"],
  ["TE", "Tellurium"],
].map(([code, label]) => ({ code, label, official: true }));

/** A very long label, to test wrapping and truncation in the dropdown. */
export const longLabelTerms: VocabularyTerm[] = [
  {
    code: "LONG",
    label:
      "Cadmium selenide core with a zinc sulfide shell grown in four cycles at 220 °C (batch series B)",
    description:
      "A long term label: the field wraps it in view mode and the option list instead of overflowing.",
    official: true,
  },
  { code: "SHORT", label: "Short", official: true },
];

/**
 * Native raw values that are no term code: openBIS stores codes as text, so
 * a number is an invalid stored value.
 */
export const vocabularyInvalidNativeValues = {
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": 42,
} as const;

/** A stored term that is not official yet. */
export const vocabularyUnofficialValues = {
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": "CSPBBR3",
} as const;

/** A code in another case and with spaces around it: still the term. */
export const vocabularyUnnormalizedValues = {
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": " cdse ",
} as const;
