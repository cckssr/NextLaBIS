/**
 * Electron and scanning probe microscopy (TEM, SEM, AFM). Variants: large
 * INTEGER, long vocabulary with unofficial terms, instrument-PC HYPERLINK,
 * raw XML display and a multi-value VARCHAR. The fully filled TEM object is a
 * correlative run with AFM on the same substrate.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
import {
  elementTerms,
  instrumentTerms,
  longLabelTerms,
} from "../mockVocabularies";
import type { MockObjectType } from "./MockObjectType";

export const microscopyModeTerms: VocabularyTerm[] = [
  {
    code: "TEM_BF",
    label: "TEM bright field (BF)",
    description: "Image formed by the direct beam.",
    official: true,
  },
  {
    code: "TEM_DF",
    label: "TEM dark field (DF)",
    description: "Image formed by one or more diffracted beams.",
    official: true,
  },
  {
    code: "HRTEM",
    label: "High-resolution TEM (HRTEM)",
    description: "Phase-contrast imaging that resolves lattice fringes.",
    official: true,
  },
  {
    code: "SAED",
    label: "Selected area electron diffraction (SAED)",
    official: true,
  },
  { code: "STEM_BF", label: "STEM bright field", official: true },
  {
    code: "STEM_ABF",
    label: "STEM annular bright field (ABF)",
    official: true,
  },
  { code: "STEM_ADF", label: "STEM annular dark field (ADF)", official: true },
  {
    code: "STEM_HAADF",
    label: "HAADF-STEM",
    description:
      "High-angle annular dark field; contrast grows with atomic number.",
    official: true,
  },
  {
    code: "EELS",
    label: "Electron energy loss spectroscopy (EELS)",
    official: true,
  },
  { code: "EFTEM", label: "Energy-filtered TEM (EFTEM)", official: true },
  { code: "TOMOGRAPHY", label: "Electron tomography", official: true },
  {
    code: "SEM_SE",
    label: "Secondary electrons (SE)",
    description: "Topographic contrast from the near-surface region.",
    official: true,
  },
  {
    code: "SEM_BSE",
    label: "Backscattered electrons (BSE)",
    description: "Compositional contrast.",
    official: true,
  },
  { code: "SEM_INLENS", label: "In-lens SE", official: true },
  {
    code: "EDX",
    label: "Energy-dispersive X-ray spectroscopy (EDX)",
    description: "Elemental mapping from characteristic X-rays.",
    official: true,
  },
  {
    code: "EBSD",
    label: "Electron backscatter diffraction (EBSD)",
    official: true,
  },
  { code: "CL", label: "Cathodoluminescence (CL)", official: true },
  { code: "TSEM", label: "Transmission SEM (t-SEM)", official: false },
  { code: "AFM_CONTACT", label: "AFM contact mode", official: true },
  {
    code: "AFM_TAPPING",
    label: "AFM tapping mode",
    description: "Intermittent contact with an oscillating cantilever.",
    official: true,
  },
  { code: "AFM_NONCONTACT", label: "AFM non-contact mode", official: true },
  { code: "AFM_PEAKFORCE", label: "AFM peak force tapping", official: true },
  { code: "AFM_PHASE", label: "AFM phase imaging", official: true },
  {
    code: "KPFM",
    label: "Kelvin probe force microscopy (KPFM)",
    description:
      "Maps the contact potential difference between tip and surface.",
    official: true,
  },
  { code: "CAFM", label: "Conductive AFM (C-AFM)", official: true },
  { code: "MFM", label: "Magnetic force microscopy (MFM)", official: true },
  {
    code: "PFM",
    label: "Piezoresponse force microscopy (PFM)",
    official: true,
  },
  { code: "LFM", label: "Lateral force microscopy (LFM)", official: false },
];

export const microscopyType: MockObjectType = {
  code: "MICROSCOPY",
  description: "Imaging session on an electron or scanning probe microscope.",
  field: "Electron and scanning probe microscopy",
  assignments: [
    {
      propertyType: {
        code: "MICROSCOPY.MODE",
        label: "Imaging mode",
        description: "Contrast mechanism or detector of the main image series.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: microscopyModeTerms,
      },
      mandatory: true,
      section: "Imaging",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.ACQUIRED_AT",
        label: "Acquired at",
        dataType: "TIMESTAMP",
      },
      mandatory: true,
      section: "Imaging",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.PIXEL_SIZE",
        label: "Pixel size (nm)",
        description: "Edge length of one image pixel on the specimen.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Imaging",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.IMAGE_COUNT",
        label: "Number of images",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Imaging",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.OPERATOR",
        label: "Operator",
        description: "Person who operated the microscope.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Imaging",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.ACCELERATION_VOLTAGE",
        label: "Acceleration voltage (kV)",
        description: "High tension of the electron gun.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Electron optics",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.MAGNIFICATION",
        label: "Magnification (×)",
        description: "Nominal magnification of the highest-resolution image.",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Electron optics",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.WORKING_DISTANCE",
        label: "Working distance (mm)",
        description: "Distance between pole piece and specimen surface.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Electron optics",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.ALIGNED",
        label: "Column aligned",
        description:
          "Astigmatism and beam tilt were corrected before acquisition.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Electron optics",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.SCAN_RATE",
        label: "Scan rate (Hz)",
        description: "Scan lines per second.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scanning probe",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.SPRING_CONSTANT",
        label: "Cantilever spring constant (N/m)",
        description: "Calibrated by the thermal noise method.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scanning probe",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.ROUGHNESS_RMS",
        label: "RMS roughness (nm)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Scanning probe",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.KEYWORDS",
        label: "Keywords",
        description: "Free tags for searching.",
        dataType: "VARCHAR",
        multiValue: true,
      },
      mandatory: false,
      section: "Documentation",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.IMAGE_SERVER",
        label: "Image folder on instrument PC",
        description:
          "Web view of the run on the instrument computer; reachable inside the lab network only.",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "Documentation",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.INSTRUMENT_METADATA",
        label: "Instrument metadata",
        description:
          "Metadata block written by the acquisition software, shown as source.",
        dataType: "XML",
      },
      mandatory: false,
      section: "Documentation",
      ordinal: 15,
      showInEditView: true,
      showRawValueInForms: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.OBSERVATIONS",
        label: "Observations",
        description:
          "Qualitative description of what the images show. Record particle shape and aggregation, visible lattice fringes and defects, and any beam damage or tip artefacts. Say which images support each statement, so that others can check it against the raw data.",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Documentation",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.CORRELATED_METHOD",
        label: "Measured with",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: instrumentTerms,
      },
      mandatory: false,
      section: "Correlation",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.SPECIMEN",
        label: "Specimen",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: longLabelTerms,
      },
      mandatory: false,
      section: "Correlation",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.EDX_ELEMENT",
        label: "Element mapped by EDX",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: elementTerms,
      },
      mandatory: false,
      section: "Correlation",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MICROSCOPY.MAIN_ELEMENT",
        label: "Dominant element",
        description: "Computed by openBIS from the EDX quantification.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: elementTerms,
      },
      mandatory: false,
      section: "Correlation",
      ordinal: 20,
      showInEditView: true,
      plugin: { name: "DOMINANT_ELEMENT_EDX", type: "DYNAMIC_PROPERTY" },
    },
  ],
  values: {
    QD_MO_TEM_001: {
      "MICROSCOPY.MAIN_ELEMENT": "CD",
      "MICROSCOPY.CORRELATED_METHOD": "UV_VIS",
      "MICROSCOPY.SPECIMEN": "LONG",
      "MICROSCOPY.EDX_ELEMENT": "CD",
      "MICROSCOPY.MODE": "HRTEM",
      "MICROSCOPY.ACQUIRED_AT": "2025-10-14 08:40:00 +0000",
      "MICROSCOPY.PIXEL_SIZE": "0.012",
      "MICROSCOPY.IMAGE_COUNT": "48",
      "MICROSCOPY.OPERATOR": "Dr. Smith",
      "MICROSCOPY.ACCELERATION_VOLTAGE": "200.0",
      "MICROSCOPY.MAGNIFICATION": "1200000",
      "MICROSCOPY.WORKING_DISTANCE": "2.0",
      "MICROSCOPY.ALIGNED": "true",
      "MICROSCOPY.SCAN_RATE": "1.0",
      "MICROSCOPY.SPRING_CONSTANT": "42.0",
      "MICROSCOPY.ROUGHNESS_RMS": "0.82",
      "MICROSCOPY.KEYWORDS": [
        "quantum dots",
        "lattice fringes",
        "CdSe/ZnS",
        "size distribution",
      ],
      "MICROSCOPY.IMAGE_SERVER": "http://192.168.10.21:8080/images/run_0042",
      "MICROSCOPY.INSTRUMENT_METADATA":
        '<?xml version="1.0" encoding="UTF-8"?>\n<acquisition>\n  <highTension unit="kV">200</highTension>\n  <camera binning="1" exposureMs="500"/>\n</acquisition>',
      "MICROSCOPY.OBSERVATIONS":
        "Nearly spherical particles, mean diameter 4.2 nm.\nLattice fringes of the (111) planes visible (images 12-19).\nAFM on the same substrate shows a sub-monolayer.",
    },
    QD_MO_SEM_001: {
      "MICROSCOPY.MODE": "SEM_INLENS",
      "MICROSCOPY.ACQUIRED_AT": "2025-11-25 14:10:00 +0000",
      "MICROSCOPY.PIXEL_SIZE": "0.74",
      "MICROSCOPY.IMAGE_COUNT": "16",
      "MICROSCOPY.ACCELERATION_VOLTAGE": "5.0",
      "MICROSCOPY.MAGNIFICATION": "150000",
      "MICROSCOPY.WORKING_DISTANCE": "4.1",
      "MICROSCOPY.ALIGNED": "false",
      "MICROSCOPY.KEYWORDS": ["aggregation"],
    },
    QD_MO_AFM_001: {
      "MICROSCOPY.MODE": "AFM_TAPPING",
      "MICROSCOPY.ACQUIRED_AT": "2026-01-16 10:25:00 +0000",
      "MICROSCOPY.PIXEL_SIZE": "19.53",
      "MICROSCOPY.IMAGE_COUNT": "6",
      "MICROSCOPY.SCAN_RATE": "0.8",
      "MICROSCOPY.SPRING_CONSTANT": "40.0",
      "MICROSCOPY.ROUGHNESS_RMS": "1.35",
      "MICROSCOPY.KEYWORDS": ["height map", "10 µm × 10 µm"],
    },
  },
  invalidValues: {
    "MICROSCOPY.MAGNIFICATION": "1.2M",
    "MICROSCOPY.ACCELERATION_VOLTAGE": "200 kV",
    "MICROSCOPY.MODE": "STM",
    "MICROSCOPY.IMAGE_SERVER": "on the instrument PC, folder run_0042",
    "MICROSCOPY.INSTRUMENT_METADATA": "<acquisition><camera></acquisition>",
  },
};
