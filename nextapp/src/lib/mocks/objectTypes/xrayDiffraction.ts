/**
 * Powder X-ray diffraction. Variants: vocabularies, XML with `schema`,
 * MANAGED_PROPERTY plugin, ARRAY_INTEGER and BOOLEAN. Only one object of the
 * mocks is an XRD measurement, so there is no partly filled record.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
import { xmlScanProgram } from "../mockXmlValues";
import type { MockObjectType } from "./MockObjectType";

export const xrdRadiationSourceTerms: VocabularyTerm[] = [
  {
    code: "CU_KA",
    label: "Cu Kα",
    description: "λ = 1.5406 Å (Kα1).",
    official: true,
  },
  {
    code: "MO_KA",
    label: "Mo Kα",
    description: "λ = 0.7093 Å (Kα1).",
    official: true,
  },
  {
    code: "CO_KA",
    label: "Co Kα",
    description: "λ = 1.7890 Å (Kα1).",
    official: true,
  },
  {
    code: "SYNCHROTRON",
    label: "Synchrotron",
    description: "Tunable, monochromated beamline radiation.",
    official: true,
  },
];

export const crystalSystemTerms: VocabularyTerm[] = [
  { code: "TRICLINIC", label: "Triclinic", official: true },
  { code: "MONOCLINIC", label: "Monoclinic", official: true },
  { code: "ORTHORHOMBIC", label: "Orthorhombic", official: true },
  { code: "TETRAGONAL", label: "Tetragonal", official: true },
  { code: "TRIGONAL", label: "Trigonal", official: true },
  { code: "HEXAGONAL", label: "Hexagonal", official: true },
  { code: "CUBIC", label: "Cubic", official: true },
];

export const xrdSampleHolderTerms: VocabularyTerm[] = [
  {
    code: "ZERO_BACKGROUND",
    label: "Zero-background Si plate",
    official: true,
  },
  { code: "CAVITY", label: "Cavity holder", official: true },
  { code: "CAPILLARY", label: "Glass capillary", official: true },
];

/** Schema of the peak list: one `peak` per reflection. */
export const xrdPeakListSchema = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">',
  '  <xs:element name="peakList">',
  "    <xs:complexType>",
  "      <xs:sequence>",
  '        <xs:element name="peak" maxOccurs="unbounded">',
  "          <xs:complexType>",
  '            <xs:attribute name="twoTheta" type="xs:decimal" use="required"/>',
  '            <xs:attribute name="intensity" type="xs:decimal" use="required"/>',
  '            <xs:attribute name="hkl" type="xs:string"/>',
  "          </xs:complexType>",
  "        </xs:element>",
  "      </xs:sequence>",
  "    </xs:complexType>",
  "  </xs:element>",
  "</xs:schema>",
].join("\n");

export const xrayDiffractionType: MockObjectType = {
  code: "XRD",
  description: "Powder X-ray diffraction measurement with peak evaluation.",
  field: "Crystallography",
  assignments: [
    {
      propertyType: {
        code: "XRD.RADIATION_SOURCE",
        label: "Radiation source",
        description: "Anode material or synchrotron beamline.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: xrdRadiationSourceTerms,
      },
      mandatory: true,
      section: "Instrument and radiation",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.WAVELENGTH",
        label: "Wavelength (Å)",
        description: "Wavelength used for all d-spacing calculations.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Instrument and radiation",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.MEASUREMENT_DATE",
        label: "Measurement date",
        dataType: "DATE",
      },
      mandatory: true,
      section: "Instrument and radiation",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.SAMPLE_SPINNING",
        label: "Sample spinning",
        description:
          "The holder rotated during the scan to improve particle statistics.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Instrument and radiation",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.TWO_THETA_START",
        label: "2θ start (°)",
        description: "First angle of the scan.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scan",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.TWO_THETA_END",
        label: "2θ end (°)",
        description: "Last angle of the scan.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scan",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.TWO_THETA_STEP",
        label: "2θ step (°)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scan",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.COUNTING_TIME",
        label: "Counting time per step (s)",
        description: "Integration time at each angle.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scan",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.CRYSTAL_SYSTEM",
        label: "Crystal system",
        description: "One of the seven crystal systems.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: crystalSystemTerms,
      },
      mandatory: false,
      section: "Structure",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.LATTICE_A",
        label: "Lattice constant a (Å)",
        description: "Length of the unit cell edge a.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Structure",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.LATTICE_B",
        label: "Lattice constant b (Å)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Structure",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.LATTICE_C",
        label: "Lattice constant c (Å)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Structure",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.MAIN_REFLECTION_HKL",
        label: "Miller indices (hkl) of the main reflection",
        description: "Indices h, k and l of the strongest reflection.",
        dataType: "ARRAY_INTEGER",
      },
      mandatory: false,
      section: "Structure",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.OBSERVED_REFLECTIONS_HKL",
        label: "Observed reflections (hkl)",
        description: "Indices h, k and l of each indexed reflection.",
        dataType: "ARRAY_INTEGER",
        multiValue: true,
      },
      mandatory: false,
      section: "Structure",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.PEAK_LIST",
        label: "Peak list",
        description:
          "Fitted reflections with position, relative intensity and indices.",
        dataType: "XML",
        schema: xrdPeakListSchema,
      },
      mandatory: false,
      section: "Evaluation",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.CRYSTALLITE_SIZE",
        label: "Crystallite size (nm)",
        description:
          "Estimated with the Scherrer equation from the width of the main reflection. The shape factor is 0.9 and instrumental broadening is subtracted first. Microstrain also broadens peaks and is not separated here, so compare the value with the particle size from TEM.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Evaluation",
      ordinal: 16,
      showInEditView: true,
      plugin: { name: "CRYSTALLITE_SIZE_SCHERRER", type: "MANAGED_PROPERTY" },
    },
    {
      propertyType: {
        code: "XRD.KA2_STRIPPED",
        label: "Kα2 contribution removed",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Evaluation",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.REFINEMENT_NOTES",
        label: "Refinement notes",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Evaluation",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.SAMPLE_HOLDER",
        label:
          "Sample holder used for the measurement (zero-background silicon, cavity or capillary)",
        description:
          "Determines the background and the amount of powder needed.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: xrdSampleHolderTerms,
      },
      mandatory: true,
      section: "Instrument and radiation",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.REFINEMENT_PARAMETERS",
        label:
          "Starting parameters of the Rietveld refinement as passed to the fitting software (JSON)",
        description:
          "Kept as written by the software; numbers must not be reformatted.",
        dataType: "JSON",
      },
      mandatory: true,
      section: "Evaluation",
      ordinal: 20,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XRD.SCAN_PROGRAM",
        label:
          "Scan program of the diffractometer as exported by the control software (XML)",
        description: "Includes the binary detector mask as one Base64 word.",
        dataType: "XML",
      },
      mandatory: true,
      section: "Scan",
      ordinal: 21,
      showInEditView: true,
    },
  ],
  values: {
    QD_MO_XRD_001: {
      "XRD.SAMPLE_HOLDER": "ZERO_BACKGROUND",
      "XRD.REFINEMENT_PARAMETERS":
        '{"spaceGroup":"F-43m","latticeA":6.0770,"scale":1.0,"uisoCd":5e-3,"countsTotal":9007199254740993,"background":"chebyshev, 6 terms {fixed: none}"}',
      "XRD.SCAN_PROGRAM": xmlScanProgram,
      "XRD.RADIATION_SOURCE": "CU_KA",
      "XRD.WAVELENGTH": "1.5406",
      "XRD.MEASUREMENT_DATE": "2025-12-11",
      "XRD.SAMPLE_SPINNING": "true",
      "XRD.TWO_THETA_START": "10.0",
      "XRD.TWO_THETA_END": "80.0",
      "XRD.TWO_THETA_STEP": "0.02",
      "XRD.COUNTING_TIME": "2.0",
      "XRD.CRYSTAL_SYSTEM": "CUBIC",
      "XRD.LATTICE_A": "6.077",
      "XRD.LATTICE_B": "6.077",
      "XRD.LATTICE_C": "6.077",
      "XRD.MAIN_REFLECTION_HKL": [1, 1, 1],
      "XRD.OBSERVED_REFLECTIONS_HKL": [
        [1, 1, 1],
        [2, 2, 0],
        [3, 1, 1],
      ],
      "XRD.PEAK_LIST":
        '<peakList>\n  <peak twoTheta="25.36" intensity="100" hkl="111"/>\n  <peak twoTheta="42.02" intensity="62" hkl="220"/>\n  <peak twoTheta="49.72" intensity="35" hkl="311"/>\n</peakList>',
      "XRD.CRYSTALLITE_SIZE": "4.1",
      "XRD.KA2_STRIPPED": "false",
      "XRD.REFINEMENT_NOTES":
        "Zinc blende CdSe, space group F-43m.\nBroad reflections as expected for nanocrystals.",
    },
  },
  invalidValues: {
    "XRD.WAVELENGTH": "1,5406",
    "XRD.RADIATION_SOURCE": "AG_KA",
    "XRD.MEASUREMENT_DATE": "11.12.2025",
    "XRD.MAIN_REFLECTION_HKL": "(111)",
    "XRD.PEAK_LIST": '<peakList><peak twoTheta="25.36"></peakList>',
    "XRD.SCAN_PROGRAM": "<scanProgram><step></scanProgram>",
  },
};
