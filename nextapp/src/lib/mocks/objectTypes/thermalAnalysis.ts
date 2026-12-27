/**
 * Thermal analysis (DSC, TGA, DTA) of quantum-dot powders: temperature
 * program as JSON, negative start temperatures, a "VALUES" pattern on the
 * heating rate and HTML written with the Word Processor widget.
 */
import { richTextReport } from "../mockRichText";
import type { MockObjectType } from "./MockObjectType";

export const thermalAtmosphereTerms = [
  { code: "N2", label: "N₂", description: "Inert purge gas.", official: true },
  { code: "AR", label: "Ar", official: true },
  { code: "SYNTHETIC_AIR", label: "Synthetic air", official: true },
  { code: "O2", label: "O₂", description: "Oxidizing.", official: true },
];

export const thermalCrucibleTerms = [
  { code: "ALUMINIUM", label: "Aluminium", official: true },
  { code: "ALUMINA", label: "Al₂O₃", official: true },
  { code: "PLATINUM", label: "Platinum", official: true },
  { code: "GOLD_PLATED_STEEL", label: "Gold-plated steel", official: false },
];

export const thermalAnalysisType: MockObjectType = {
  code: "THERMAL_ANALYSIS",
  description: "Thermal analysis run (DSC, TGA or DTA) on a material.",
  field: "Thermodynamics / thermal analysis",
  assignments: [
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.RUN_TITLE",
        label: "Run title",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "General",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.MEASUREMENT_DATE",
        label: "Measurement date",
        description: "Day on which the run was recorded.",
        dataType: "DATE",
      },
      mandatory: true,
      section: "General",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.INSTRUMENT",
        label: "Thermal analyzer",
        description: "Instrument the run was recorded with.",
        dataType: "OBJECT",
        objectTypeCode: "THERMAL_ANALYZER",
      },
      mandatory: false,
      section: "General",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.SAMPLE_MASS_MG",
        label: "Sample mass (mg)",
        description: "Initial mass of the material in the crucible.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Specimen and crucible",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.CRUCIBLE_MATERIAL",
        label: "Crucible material",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: thermalCrucibleTerms,
      },
      mandatory: true,
      section: "Specimen and crucible",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.ATMOSPHERE",
        label: "Atmosphere",
        description: "Purge gas in the furnace.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: thermalAtmosphereTerms,
      },
      mandatory: true,
      section: "Specimen and crucible",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.GAS_FLOW_ML_MIN",
        label: "Purge gas flow (mL/min)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Specimen and crucible",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.HEATING_RATE_K_MIN",
        label: "Heating rate (K/min)",
        description: "Standard heating rate of the main dynamic segment.",
        dataType: "INTEGER",
      },
      mandatory: true,
      section: "Temperature program",
      ordinal: 8,
      showInEditView: true,
      pattern: '"5", "10", "20"',
      patternType: "VALUES",
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.START_TEMPERATURE_C",
        label: "Start temperature (°C)",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Temperature program",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.END_TEMPERATURE_C",
        label: "End temperature (°C)",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Temperature program",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.TEMPERATURE_PROGRAM",
        label: "Temperature program",
        description:
          "Segments of the furnace program with rate (K/min), target temperature (°C) and hold time (min). The segments run in the listed order. A negative rate cools the furnace, and a rate of zero together with a hold time describes an isothermal step.",
        dataType: "JSON",
      },
      mandatory: false,
      section: "Temperature program",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.ONSET_TEMPERATURE_C",
        label: "Onset temperature (°C)",
        description: "Extrapolated onset of the main thermal event.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.ENTHALPY_J_G",
        label: "Enthalpy (J/g)",
        description: "Integrated peak area; positive for endothermic events.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.MASS_LOSS_PERCENT",
        label: "Mass loss (%)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.BASELINE_CORRECTED",
        label: "Baseline corrected",
        description: "An empty-crucible baseline was subtracted.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMAL_ANALYSIS.EVALUATION",
        label: "Evaluation",
        description: "Formatted interpretation of the curves.",
        dataType: "MULTILINE_VARCHAR",
        metaData: { custom_widget: "Word Processor" },
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
  ],
  values: {
    QD_TA_DSC_001: {
      "THERMAL_ANALYSIS.RUN_TITLE": "DSC of oleate-capped CdSe quantum dots",
      "THERMAL_ANALYSIS.MEASUREMENT_DATE": "2025-11-04",
      "THERMAL_ANALYSIS.INSTRUMENT": "20230301090000000-7101",
      "THERMAL_ANALYSIS.SAMPLE_MASS_MG": "5.24",
      "THERMAL_ANALYSIS.CRUCIBLE_MATERIAL": "ALUMINIUM",
      "THERMAL_ANALYSIS.ATMOSPHERE": "N2",
      "THERMAL_ANALYSIS.GAS_FLOW_ML_MIN": "50.0",
      "THERMAL_ANALYSIS.HEATING_RATE_K_MIN": "10",
      "THERMAL_ANALYSIS.START_TEMPERATURE_C": "-80.0",
      "THERMAL_ANALYSIS.END_TEMPERATURE_C": "300.0",
      "THERMAL_ANALYSIS.TEMPERATURE_PROGRAM":
        '{"segments":[{"rate":0,"target":-80.0,"hold":5},{"rate":10,"target":300.0,"hold":2},{"rate":-20,"target":25.0,"hold":0}]}',
      "THERMAL_ANALYSIS.ONSET_TEMPERATURE_C": "8.7",
      "THERMAL_ANALYSIS.ENTHALPY_J_G": "21.4",
      "THERMAL_ANALYSIS.MASS_LOSS_PERCENT": "0.4",
      "THERMAL_ANALYSIS.BASELINE_CORRECTED": "true",
      "THERMAL_ANALYSIS.EVALUATION": richTextReport,
    },
    QD_TA_TGA_001: {
      "THERMAL_ANALYSIS.RUN_TITLE": "TGA of ligand decomposition",
      "THERMAL_ANALYSIS.MEASUREMENT_DATE": "2025-12-02",
      "THERMAL_ANALYSIS.SAMPLE_MASS_MG": "10.87",
      "THERMAL_ANALYSIS.CRUCIBLE_MATERIAL": "ALUMINA",
      "THERMAL_ANALYSIS.ATMOSPHERE": "SYNTHETIC_AIR",
      "THERMAL_ANALYSIS.HEATING_RATE_K_MIN": "5",
      "THERMAL_ANALYSIS.START_TEMPERATURE_C": "25.0",
      "THERMAL_ANALYSIS.END_TEMPERATURE_C": "800.0",
      "THERMAL_ANALYSIS.MASS_LOSS_PERCENT": "18.6",
      "THERMAL_ANALYSIS.BASELINE_CORRECTED": "false",
    },
    QD_TA_DTA_001: {
      "THERMAL_ANALYSIS.RUN_TITLE": "DTA screening run",
      "THERMAL_ANALYSIS.MEASUREMENT_DATE": "2026-01-15",
      "THERMAL_ANALYSIS.SAMPLE_MASS_MG": "12.0",
      "THERMAL_ANALYSIS.CRUCIBLE_MATERIAL": "PLATINUM",
      "THERMAL_ANALYSIS.ATMOSPHERE": "AR",
      "THERMAL_ANALYSIS.HEATING_RATE_K_MIN": "20",
      "THERMAL_ANALYSIS.START_TEMPERATURE_C": "25.0",
      "THERMAL_ANALYSIS.END_TEMPERATURE_C": "1000.0",
      "THERMAL_ANALYSIS.TEMPERATURE_PROGRAM":
        '{"segments":[{"rate":20,"target":1000.0,"hold":0}]}',
      "THERMAL_ANALYSIS.EVALUATION":
        "<p>Melting of the <b>oleate ligand shell</b> near 10 °C.</p><ul><li>No glass transition above −80 °C</li><li>Mass loss below 0.5 % after the run</li></ul>",
    },
  },
  invalidValues: {
    "THERMAL_ANALYSIS.SAMPLE_MASS_MG": "5,24",
    "THERMAL_ANALYSIS.HEATING_RATE_K_MIN": "10 K/min",
    "THERMAL_ANALYSIS.ATMOSPHERE": "HELIUM",
    "THERMAL_ANALYSIS.TEMPERATURE_PROGRAM": '{"segments":[',
    "THERMAL_ANALYSIS.INSTRUMENT": "the DSC in room 2.14",
  },
  referenceObjects: [
    {
      permId: "20230301090000000-7101",
      identifier: "/LAB/INSTRUMENTS/DSC_01",
      code: "DSC_01",
      objectTypeCode: "THERMAL_ANALYZER",
      name: "Heat-flux DSC",
    },
  ],
};
