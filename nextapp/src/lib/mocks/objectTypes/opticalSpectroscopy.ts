/**
 * Optical spectroscopy of quantum dots: absorption, fluorescence,
 * temperature-dependent PL and Raman. Variants: multi-value vocabulary,
 * ARRAY_REAL, ARRAY_TIMESTAMP, Spreadsheet XML and a very long section name.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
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
  code: "EXPERIMENTAL_STEP.OPTICAL_SPECTROSCOPY",
  description:
    "Steady-state optical spectroscopy of a sample: absorption, emission and Raman.",
  field: "Optics / spectroscopy",
  assignments: [
    {
      propertyType: {
        code: "OPT_TECHNIQUE",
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
        code: "OPT_MEASUREMENT_DATE",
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
        code: "OPT_ACQUISITION_TIMES",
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
        code: "OPT_SOLVENT_OR_SUBSTRATE",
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
        code: "OPT_EXCITATION_WAVELENGTH",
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
        code: "OPT_LASER_POWER",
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
        code: "OPT_GRATING",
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
        code: "OPT_SLIT_WIDTH",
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
        code: "OPT_INTEGRATION_TIME",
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
        code: "OPT_DETECTORS",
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
        code: "OPT_TEMPERATURE",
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
        code: "OPT_CRYOSTAT_USED",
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
        code: "OPT_DARK_CORRECTED",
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
        code: "OPT_PEAK_POSITIONS",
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
        code: "OPT_FWHM",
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
        code: "OPT_SPECTRUM_TABLE",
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
        code: "OPT_EVALUATION_NOTES",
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
        code: "OPT_SPECTRAL_RANGE_START",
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
        code: "OPT_SPECTRAL_RANGE_END",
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
        code: "OPT_SPECTRAL_RANGE_UNIT",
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
  ],
  values: {
    QD_OP_ABS_001: {
      OPT_SPECTRAL_RANGE_START: "300.0",
      OPT_SPECTRAL_RANGE_END: "800.0",
      OPT_SPECTRAL_RANGE_UNIT: "NM",
      OPT_TECHNIQUE: "UV_VIS_ABSORPTION",
      OPT_MEASUREMENT_DATE: "2025-09-18",
      OPT_ACQUISITION_TIMES: ["2025-09-18 08:12:00 +0000"],
      OPT_SOLVENT_OR_SUBSTRATE: "Toluene, quartz cuvette (10 mm)",
      OPT_SLIT_WIDTH: "200.0",
      OPT_INTEGRATION_TIME: "100",
      OPT_DETECTORS: ["PMT", "INGAAS_ARRAY"],
      OPT_TEMPERATURE: "293.15",
      OPT_CRYOSTAT_USED: "false",
      OPT_DARK_CORRECTED: "true",
      OPT_PEAK_POSITIONS: [578.0, 480.5],
      OPT_FWHM: "32.0",
      OPT_SPECTRUM_TABLE: spreadsheetValue([
        ["nm", "absorbance"],
        ["480", "0.412"],
        ["578", "0.187"],
        ["700", "0.002"],
      ]),
    },
    QD_OP_FL_001: {
      OPT_SPECTRAL_RANGE_START: "420.0",
      OPT_SPECTRAL_RANGE_END: "750.0",
      OPT_SPECTRAL_RANGE_UNIT: "NM",
      OPT_TECHNIQUE: "PHOTOLUMINESCENCE",
      OPT_MEASUREMENT_DATE: "2025-10-02",
      OPT_SOLVENT_OR_SUBSTRATE: "Toluene",
      OPT_EXCITATION_WAVELENGTH: "405.0",
      OPT_LASER_POWER: "1.0",
      OPT_GRATING: "300",
      OPT_SLIT_WIDTH: "50.0",
      OPT_INTEGRATION_TIME: "200",
      OPT_DETECTORS: ["CCD_SI", "SPAD"],
      OPT_DARK_CORRECTED: "true",
      OPT_PEAK_POSITIONS: [595.0],
      OPT_FWHM: "29.5",
    },
    QD_OP_PL_TEMP: {
      OPT_SPECTRAL_RANGE_START: "1.9",
      OPT_SPECTRAL_RANGE_END: "2.3",
      OPT_SPECTRAL_RANGE_UNIT: "EV",
      OPT_TECHNIQUE: "TEMPERATURE_DEPENDENT_PL",
      OPT_MEASUREMENT_DATE: "2026-01-21",
      OPT_ACQUISITION_TIMES: [
        "2026-01-21 09:05:00 +0000",
        "2026-01-21 11:30:00 +0000",
        "2026-01-21 14:45:00 +0000",
      ],
      OPT_SOLVENT_OR_SUBSTRATE: "Drop-cast film on sapphire",
      OPT_EXCITATION_WAVELENGTH: "405.0",
      OPT_LASER_POWER: "0.05",
      OPT_GRATING: "600",
      OPT_SLIT_WIDTH: "100.0",
      OPT_INTEGRATION_TIME: "500",
      OPT_DETECTORS: ["CCD_SI", "INGAAS_ARRAY", "PMT"],
      OPT_TEMPERATURE: "4.0",
      OPT_CRYOSTAT_USED: "true",
      OPT_DARK_CORRECTED: "true",
      OPT_PEAK_POSITIONS: [576.4, 583.1, 594.8],
      OPT_FWHM: "18.7",
      OPT_SPECTRUM_TABLE: spreadsheetValue([
        ["T / K", "peak / nm"],
        ["4", "576.4"],
        ["100", "580.2"],
        ["200", "587.6"],
        ["300", "594.8"],
      ]),
      OPT_EVALUATION_NOTES:
        "Voigt fit after linear baseline subtraction.\nRange 800-820 nm excluded (second order of the laser).\nDetector response correction applied.",
    },
    QD_OP_RAMAN: {
      OPT_SPECTRAL_RANGE_START: "100.0",
      OPT_SPECTRAL_RANGE_END: "3200.0",
      OPT_SPECTRAL_RANGE_UNIT: "WAVENUMBER",
      OPT_TECHNIQUE: "RAMAN",
      OPT_MEASUREMENT_DATE: "2026-02-05",
      OPT_EXCITATION_WAVELENGTH: "532.0",
      OPT_LASER_POWER: "0.5",
      OPT_GRATING: "1800",
      OPT_DETECTORS: ["CCD_SI"],
      OPT_CRYOSTAT_USED: "false",
      OPT_PEAK_POSITIONS: [208.3, 285.0, 416.5],
    },
  },
  invalidValues: {
    OPT_EXCITATION_WAVELENGTH: "532,0",
    OPT_GRATING: "600 lines/mm",
    OPT_TECHNIQUE: "FTIR",
    OPT_PEAK_POSITIONS: "576.4; 594.8",
    OPT_SPECTRUM_TABLE: "<DATA>unclosed",
  },
};
