/**
 * Optical spectroscopy of quantum dots: absorption, fluorescence,
 * temperature-dependent PL and Raman. Variants: multi-value vocabulary,
 * ARRAY_REAL, ARRAY_TIMESTAMP, Spreadsheet XML and a very long section name.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
import {
  instrumentConfigPropertyType,
  xmlInstrumentConfig,
  xmlLongConfig,
  xmlNotWellFormed,
  xmlResponseCorrection,
  xmlSingleLine,
} from "../mockXmlValues";
import type { MockObjectType } from "./MockObjectType";

export const opticalTechniqueTerms: VocabularyTerm[] = [
  { code: "UV_VIS_ABSORPTION", label: "UV-Vis-NIR absorption", official: true },
  { code: "PHOTOLUMINESCENCE", label: "Photoluminescence", official: true },
  {
    code: "TEMPERATURE_DEPENDENT_PL",
    label: "Temperature-dependent photoluminescence",
    official: true,
  },
  { code: "RAMAN", label: "Raman spectroscopy", official: true },
];

export const opticalDetectorTerms: VocabularyTerm[] = [
  {
    code: "CCD_SI",
    label: "Si CCD",
    description: "Cooled silicon CCD for 300–1000 nm.",
    official: true,
  },
  {
    code: "INGAAS_ARRAY",
    label: "InGaAs array",
    description: "Linear InGaAs array for the near infrared (900–1700 nm).",
    official: true,
  },
  { code: "PMT", label: "Photomultiplier tube (PMT)", official: true },
  { code: "SI_PHOTODIODE", label: "Si photodiode", official: true },
  {
    code: "SPAD",
    label: "Single-photon avalanche diode (SPAD)",
    official: false,
  },
];

/** Spreadsheet widget value: base64 JSON in `<DATA>`, as the openBIS ELN stores it. */
function spreadsheetValue(rows: string[][]): string {
  const sheet = {
    headers: ["A", "B"],
    data: rows,
    style: {},
    meta: null,
    width: [80, 80],
  };
  return `<?xml version="1.0" encoding="UTF-8"?><DATA>${btoa(JSON.stringify(sheet))}</DATA>`;
}

/** Units of the spectral range: the unit lives in its own field. */
export const spectralUnitTerms = [
  { code: "NM", label: "nm", official: true },
  { code: "EV", label: "eV", official: true },
  { code: "WAVENUMBER", label: "cm⁻¹", official: true },
];

export const opticalSpectroscopyType: MockObjectType = {
  code: "OPTICAL_SPECTROSCOPY",
  description:
    "Steady-state optical spectroscopy of a sample: absorption, emission and Raman.",
  field: "Optics / spectroscopy",
  assignments: [
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.TECHNIQUE",
        label: "Technique",
        description: "Spectroscopic method used for this measurement.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: opticalTechniqueTerms,
      },
      mandatory: true,
      section: "Measurement",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.MEASUREMENT_DATE",
        label: "Measurement date",
        dataType: "DATE",
      },
      mandatory: true,
      section: "Measurement",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.ACQUISITION_TIMES",
        label: "Acquisition times",
        description: "Start time of every recorded spectrum (UTC).",
        dataType: "ARRAY_TIMESTAMP",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SOLVENT_OR_SUBSTRATE",
        label: "Solvent or substrate",
        description: "Matrix the quantum dots were measured in or on.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.EXCITATION_WAVELENGTH",
        label: "Excitation wavelength (nm)",
        description: "Centre wavelength of the excitation source.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.LASER_POWER",
        label: "Laser power (mW)",
        description: "Optical power measured at the sample position.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.GRATING",
        label: "Grating (lines/mm)",
        description: "Groove density of the spectrometer grating.",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SLIT_WIDTH",
        label: "Slit width (µm)",
        description: "Entrance slit of the spectrometer.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.INTEGRATION_TIME",
        label: "Integration time (ms)",
        description: "Exposure time per accumulation.",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.DETECTORS",
        label: "Detectors used",
        description: "All detectors that recorded data during the run.",
        dataType: "CONTROLLEDVOCABULARY",
        multiValue: true,
        vocabularyTerms: opticalDetectorTerms,
      },
      mandatory: false,
      section: "Optical setup",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.TEMPERATURE",
        label: "Temperature (K)",
        description:
          "Sample temperature at the cold finger or in the cuvette holder.",
        dataType: "REAL",
      },
      mandatory: false,
      section:
        "Cryostat, environmental conditions and detector synchronisation settings",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.CRYOSTAT_USED",
        label: "Cryostat used",
        description:
          "The sample was mounted in a closed-cycle helium cryostat.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section:
        "Cryostat, environmental conditions and detector synchronisation settings",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.DARK_CORRECTED",
        label: "Dark spectrum subtracted",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section:
        "Cryostat, environmental conditions and detector synchronisation settings",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS",
        label: "Peak positions (nm; Raman: cm⁻¹)",
        description:
          "Fitted band maxima, in wavelength for absorption and emission and in Raman shift for Raman spectra.",
        dataType: "ARRAY_REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.FWHM",
        label: "Linewidth, FWHM (nm; Raman: cm⁻¹)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SPECTRUM_TABLE",
        label: "Spectrum table",
        description: "Selected points of the spectrum.",
        dataType: "XML",
        metaData: { custom_widget: "Spreadsheet" },
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.EVALUATION_NOTES",
        label: "Evaluation notes",
        description:
          "Describes how the spectra were evaluated. Note the baseline model, the line shape used for fitting and any excluded spectral ranges. Intensities of different detectors are only comparable after correction with the response function of the setup, so state whether that correction was applied.",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Results",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_START",
        label: "Spectral range start",
        description:
          "Lower end of the recorded range, in the unit chosen below.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Spectral range",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_END",
        label: "Spectral range end",
        description:
          "Upper end of the recorded range, in the unit chosen below.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Spectral range",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_UNIT",
        label: "Spectral range unit",
        description:
          "Unit of the two values above, kept in a separate field as in the BAM ellipsometry types.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: spectralUnitTerms,
      },
      mandatory: false,
      section: "Spectral range",
      ordinal: 20,
      showInEditView: true,
    },
    {
      propertyType: instrumentConfigPropertyType,
      mandatory: false,
      section: "Instrument export",
      ordinal: 21,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS",
        label: "Control software settings",
        description: "Written by the instrument's managed property script.",
        dataType: "JSON",
      },
      mandatory: true,
      section: "Instrument export",
      ordinal: 22,
      showInEditView: true,
      plugin: { name: "SPECTROMETER_SETTINGS", type: "MANAGED_PROPERTY" },
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION",
        label: "Detector response correction",
        description: "Correction factors written by the calibration script.",
        dataType: "XML",
      },
      mandatory: true,
      section: "Instrument export",
      ordinal: 23,
      showInEditView: true,
      plugin: { name: "RESPONSE_CORRECTION", type: "MANAGED_PROPERTY" },
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION",
        label:
          "Precursor solution used as blank for the baseline of the absorption and emission spectra",
        description:
          "Solution without quantum dots, measured in the same cuvette.",
        dataType: "OBJECT",
        objectTypeCode: "PRECURSOR_SOLUTION",
      },
      mandatory: true,
      section: "Measured sample",
      ordinal: 24,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "OPTICAL_SPECTROSCOPY.PRECURSOR",
        label: "Precursor of the measured batch",
        description:
          "Computed by openBIS from the parent of the measured sample.",
        dataType: "OBJECT",
        objectTypeCode: "PRECURSOR_SOLUTION",
      },
      mandatory: false,
      section: "Measured sample",
      ordinal: 25,
      showInEditView: true,
      plugin: { name: "PRECURSOR_FROM_PARENT", type: "DYNAMIC_PROPERTY" },
    },
  ],
  values: {
    QD_OP_ABS_001: {
      "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG": xmlLongConfig,
      "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS":
        '{"integrationTimeMs":200,"excitationNm":405,"filters":["LP450"]}',
      "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION": xmlResponseCorrection,
      "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION": "20260112140000020-7020",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_START": "300.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_END": "800.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_UNIT": "NM",
      "OPTICAL_SPECTROSCOPY.TECHNIQUE": "UV_VIS_ABSORPTION",
      "OPTICAL_SPECTROSCOPY.MEASUREMENT_DATE": "2025-09-18",
      "OPTICAL_SPECTROSCOPY.ACQUISITION_TIMES": ["2025-09-18 08:12:00 +0000"],
      "OPTICAL_SPECTROSCOPY.SOLVENT_OR_SUBSTRATE":
        "Toluene, quartz cuvette (10 mm)",
      "OPTICAL_SPECTROSCOPY.SLIT_WIDTH": "200.0",
      "OPTICAL_SPECTROSCOPY.INTEGRATION_TIME": "100",
      "OPTICAL_SPECTROSCOPY.DETECTORS": ["PMT", "INGAAS_ARRAY"],
      "OPTICAL_SPECTROSCOPY.TEMPERATURE": "293.15",
      "OPTICAL_SPECTROSCOPY.CRYOSTAT_USED": "false",
      "OPTICAL_SPECTROSCOPY.DARK_CORRECTED": "true",
      "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS": [578.0, 480.5],
      "OPTICAL_SPECTROSCOPY.FWHM": "32.0",
      "OPTICAL_SPECTROSCOPY.SPECTRUM_TABLE": spreadsheetValue([
        ["nm", "absorbance"],
        ["480", "0.412"],
        ["578", "0.187"],
        ["700", "0.002"],
      ]),
    },
    QD_OP_FL_001: {
      "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG": xmlInstrumentConfig,
      "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS":
        '{"integrationTimeMs":200,"excitationNm":405,"filters":["LP450"]}',
      "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION": xmlResponseCorrection,
      "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION": "20260112140000020-7020",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_START": "420.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_END": "750.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_UNIT": "NM",
      "OPTICAL_SPECTROSCOPY.TECHNIQUE": "PHOTOLUMINESCENCE",
      "OPTICAL_SPECTROSCOPY.MEASUREMENT_DATE": "2025-10-02",
      "OPTICAL_SPECTROSCOPY.SOLVENT_OR_SUBSTRATE": "Toluene",
      "OPTICAL_SPECTROSCOPY.EXCITATION_WAVELENGTH": "405.0",
      "OPTICAL_SPECTROSCOPY.LASER_POWER": "1.0",
      "OPTICAL_SPECTROSCOPY.GRATING": "300",
      "OPTICAL_SPECTROSCOPY.SLIT_WIDTH": "50.0",
      "OPTICAL_SPECTROSCOPY.INTEGRATION_TIME": "200",
      "OPTICAL_SPECTROSCOPY.DETECTORS": ["CCD_SI", "SPAD"],
      "OPTICAL_SPECTROSCOPY.DARK_CORRECTED": "true",
      "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS": [595.0],
      "OPTICAL_SPECTROSCOPY.FWHM": "29.5",
    },
    QD_OP_PL_TEMP: {
      "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG": xmlSingleLine,
      "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS":
        '{"integrationTimeMs":200,"excitationNm":405,"filters":["LP450"]}',
      "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION": xmlResponseCorrection,
      "OPTICAL_SPECTROSCOPY.BLANK_SOLUTION": "20260112140000020-7020",
      "OPTICAL_SPECTROSCOPY.PRECURSOR": "20260110101500018-7018",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_START": "1.9",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_END": "2.3",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_UNIT": "EV",
      "OPTICAL_SPECTROSCOPY.TECHNIQUE": "TEMPERATURE_DEPENDENT_PL",
      "OPTICAL_SPECTROSCOPY.MEASUREMENT_DATE": "2026-01-21",
      "OPTICAL_SPECTROSCOPY.ACQUISITION_TIMES": [
        "2026-01-21 09:05:00 +0000",
        "2026-01-21 11:30:00 +0000",
        "2026-01-21 14:45:00 +0000",
      ],
      "OPTICAL_SPECTROSCOPY.SOLVENT_OR_SUBSTRATE": "Drop-cast film on sapphire",
      "OPTICAL_SPECTROSCOPY.EXCITATION_WAVELENGTH": "405.0",
      "OPTICAL_SPECTROSCOPY.LASER_POWER": "0.05",
      "OPTICAL_SPECTROSCOPY.GRATING": "600",
      "OPTICAL_SPECTROSCOPY.SLIT_WIDTH": "100.0",
      "OPTICAL_SPECTROSCOPY.INTEGRATION_TIME": "500",
      "OPTICAL_SPECTROSCOPY.DETECTORS": ["CCD_SI", "INGAAS_ARRAY", "PMT"],
      "OPTICAL_SPECTROSCOPY.TEMPERATURE": "4.0",
      "OPTICAL_SPECTROSCOPY.CRYOSTAT_USED": "true",
      "OPTICAL_SPECTROSCOPY.DARK_CORRECTED": "true",
      "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS": [576.4, 583.1, 594.8],
      "OPTICAL_SPECTROSCOPY.FWHM": "18.7",
      "OPTICAL_SPECTROSCOPY.SPECTRUM_TABLE": spreadsheetValue([
        ["T / K", "peak / nm"],
        ["4", "576.4"],
        ["100", "580.2"],
        ["200", "587.6"],
        ["300", "594.8"],
      ]),
      "OPTICAL_SPECTROSCOPY.EVALUATION_NOTES":
        "Voigt fit after linear baseline subtraction.\nRange 800-820 nm excluded (second order of the laser).\nDetector response correction applied.",
    },
    QD_OP_RAMAN: {
      "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS":
        '{"integrationTimeMs":200,"excitationNm":405,"filters":["LP450"]}',
      "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION": xmlResponseCorrection,
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_START": "100.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_END": "3200.0",
      "OPTICAL_SPECTROSCOPY.SPECTRAL_RANGE_UNIT": "WAVENUMBER",
      "OPTICAL_SPECTROSCOPY.TECHNIQUE": "RAMAN",
      "OPTICAL_SPECTROSCOPY.MEASUREMENT_DATE": "2026-02-05",
      "OPTICAL_SPECTROSCOPY.EXCITATION_WAVELENGTH": "532.0",
      "OPTICAL_SPECTROSCOPY.LASER_POWER": "0.5",
      "OPTICAL_SPECTROSCOPY.GRATING": "1800",
      "OPTICAL_SPECTROSCOPY.DETECTORS": ["CCD_SI"],
      "OPTICAL_SPECTROSCOPY.CRYOSTAT_USED": "false",
      "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS": [208.3, 285.0, 416.5],
    },
  },
  invalidValues: {
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG": xmlNotWellFormed,
    "OPTICAL_SPECTROSCOPY.EXCITATION_WAVELENGTH": "532,0",
    "OPTICAL_SPECTROSCOPY.GRATING": "600 lines/mm",
    "OPTICAL_SPECTROSCOPY.TECHNIQUE": "FTIR",
    "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS": "576.4; 594.8",
    "OPTICAL_SPECTROSCOPY.SPECTRUM_TABLE": "<DATA>unclosed",
  },
};
