/**
 * Property types, assignments and raw values for a quantum-dot object type,
 * covering every openBIS data type at least once.
 *
 * Values are raw, in the shapes the V3 JSON-RPC API can return in
 * `properties` (see `RawPropertyValue`): mostly strings (numbers with "." as
 * decimal separator, booleans as "true"/"false", timestamps as
 * "YYYY-MM-DD HH:mm:ss Z"), lists for ARRAY_* types, absent or "" when unset.
 * `propertyEdgeCaseValuesNative` holds the native (number/boolean) forms.
 * The exact wire format of a server is confirmed in Phase 2. Fields get typed
 * values through their data type's `PropertyCodec`, so the mocks also
 * exercise parsing.
 */
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValues,
} from "@/lib/properties/model";
import { toSpreadsheetValue } from "./mockXmlValues";

export const coreMaterialTerms = [
  { code: "CDSE", label: "CdSe", official: true },
  { code: "PBS", label: "PbS", official: true },
  { code: "INP", label: "InP", official: true },
  { code: "CSPBBR3", label: "CsPbBr₃", official: false },
];

export const storageSolventTerms = [
  { code: "TOLUENE", label: "Toluene", official: true },
  { code: "HEXANE", label: "Hexane", official: true },
  { code: "CYCLOHEXANE", label: "Cyclohexane", official: true },
  { code: "CHLOROFORM", label: "Chloroform", official: true },
];

export const mockPropertyTypes = {
  // VARCHAR
  SAMPLE_NAME: {
    code: "QUANTUM_DOT_SAMPLE.SAMPLE_NAME",
    label: "Sample name",
    description: "Human-readable name of the quantum dot sample.",
    dataType: "VARCHAR",
  },
  BATCH_NUMBER: {
    code: "QUANTUM_DOT_SAMPLE.BATCH_NUMBER",
    label: "Batch number",
    description: "Synthesis batch identifier, e.g. BATCH_001.",
    dataType: "VARCHAR",
    managedInternally: true,
  },
  // CONTROLLEDVOCABULARY
  CORE_MATERIAL: {
    code: "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
    label: "Core material",
    description: "Material of the quantum dot core.",
    dataType: "CONTROLLEDVOCABULARY",
    vocabularyTerms: coreMaterialTerms,
  },
  STORAGE_SOLVENT: {
    code: "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT",
    label: "Storage solvent",
    dataType: "CONTROLLEDVOCABULARY",
    vocabularyTerms: storageSolventTerms,
  },
  // REAL
  PARTICLE_SIZE_NM: {
    code: "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM",
    label: "Particle size (nm)",
    description: "Mean core diameter from TEM.",
    dataType: "REAL",
  },
  EMISSION_WAVELENGTH_NM: {
    code: "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM",
    label: "Emission wavelength (nm)",
    description: "Peak of the photoluminescence spectrum.",
    dataType: "REAL",
  },
  PHOTOLUMINESCENCE_QY: {
    code: "QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY",
    label: "Photoluminescence quantum yield (0–1)",
    description:
      "Ratio of emitted to absorbed photons, measured with an integrating sphere against Rhodamine 6G as reference.",
    dataType: "REAL",
  },
  CARRIER_MOBILITY: {
    code: "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY",
    label: "Carrier mobility (cm²/Vs)",
    dataType: "REAL",
  },
  // INTEGER
  STORAGE_TEMPERATURE: {
    code: "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE",
    label: "Storage temperature (°C)",
    dataType: "INTEGER",
  },
  QUALITY_SCORE: {
    code: "QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
    label: "Quality score",
    description: "Internal score from 0 to 100.",
    dataType: "INTEGER",
  },
  // BOOLEAN
  IS_VALIDATED: {
    code: "QUANTUM_DOT_SAMPLE.IS_VALIDATED",
    label: "Validated",
    description: "The sample passed the quality check.",
    dataType: "BOOLEAN",
  },
  // MULTILINE_VARCHAR
  PREPARATION_NOTES: {
    code: "QUANTUM_DOT_SAMPLE.PREPARATION_NOTES",
    label: "Preparation notes",
    dataType: "MULTILINE_VARCHAR",
  },
  // HYPERLINK
  PROTOCOL_URL: {
    code: "QUANTUM_DOT_SAMPLE.PROTOCOL_URL",
    label: "Protocol",
    dataType: "HYPERLINK",
  },
  // DATE
  SYNTHESIS_DATE: {
    code: "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE",
    label: "Synthesis date",
    dataType: "DATE",
  },
  // TIMESTAMP
  EXPIRATION_DATE: {
    code: "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE",
    label: "Expires",
    dataType: "TIMESTAMP",
  },
  // OBJECT (reference to an object)
  PRECURSOR: {
    code: "QUANTUM_DOT_SAMPLE.PRECURSOR",
    label: "Precursor",
    description: "Precursor solution the batch was synthesized from.",
    dataType: "OBJECT",
    objectTypeCode: "PRECURSOR_SOLUTION",
  },
  // MATERIAL (legacy)
  LEGACY_MATERIAL: {
    code: "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL",
    label: "Legacy material",
    dataType: "MATERIAL",
  },
  // XML
  SPECTRUM_TABLE: {
    code: "QUANTUM_DOT_SAMPLE.SPECTRUM_TABLE",
    label: "Spectrum table",
    dataType: "XML",
    metaData: { custom_widget: "Spreadsheet" },
  },
  // JSON (openBIS 7)
  MEASUREMENT_SETTINGS: {
    code: "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    label: "Measurement settings",
    dataType: "JSON",
  },
  // ARRAY_* (openBIS 7)
  DETECTOR_CHANNELS: {
    code: "QUANTUM_DOT_SAMPLE.DETECTOR_CHANNELS",
    label: "Detector channels",
    dataType: "ARRAY_INTEGER",
  },
  ABSORPTION_PEAKS_NM: {
    code: "QUANTUM_DOT_SAMPLE.ABSORPTION_PEAKS_NM",
    label: "Absorption peaks (nm)",
    dataType: "ARRAY_REAL",
  },
  SYNONYMS: {
    code: "QUANTUM_DOT_SAMPLE.SYNONYMS",
    label: "Synonyms",
    dataType: "ARRAY_STRING",
  },
  MEASUREMENT_TIMES: {
    code: "QUANTUM_DOT_SAMPLE.MEASUREMENT_TIMES",
    label: "Measurement times",
    dataType: "ARRAY_TIMESTAMP",
  },
} satisfies Record<string, PropertyTypeDefinition>;

export type MockPropertyCode = keyof typeof mockPropertyTypes;

type AssignmentSettings = Omit<PropertyAssignment, "propertyType">;

const assignmentSettings: Record<MockPropertyCode, AssignmentSettings> = {
  SAMPLE_NAME: {
    mandatory: true,
    section: "General",
    ordinal: 1,
    showInEditView: true,
  },
  BATCH_NUMBER: {
    mandatory: true,
    section: "General",
    ordinal: 2,
    showInEditView: true,
  },
  SYNTHESIS_DATE: {
    mandatory: false,
    section: "General",
    ordinal: 3,
    showInEditView: true,
  },
  IS_VALIDATED: {
    mandatory: false,
    section: "General",
    ordinal: 4,
    showInEditView: true,
  },
  QUALITY_SCORE: {
    mandatory: false,
    section: "General",
    ordinal: 5,
    showInEditView: true,
  },
  CORE_MATERIAL: {
    mandatory: true,
    section: "Composition",
    ordinal: 6,
    showInEditView: true,
  },
  PRECURSOR: {
    mandatory: false,
    section: "Composition",
    ordinal: 7,
    showInEditView: true,
  },
  LEGACY_MATERIAL: {
    mandatory: false,
    section: "Composition",
    ordinal: 8,
    showInEditView: false,
  },
  PARTICLE_SIZE_NM: {
    mandatory: false,
    section: "Optical properties",
    ordinal: 9,
    showInEditView: true,
  },
  EMISSION_WAVELENGTH_NM: {
    mandatory: false,
    section: "Optical properties",
    ordinal: 10,
    showInEditView: true,
  },
  PHOTOLUMINESCENCE_QY: {
    mandatory: false,
    section: "Optical properties",
    ordinal: 11,
    showInEditView: true,
  },
  CARRIER_MOBILITY: {
    mandatory: false,
    section: "Optical properties",
    ordinal: 12,
    showInEditView: true,
  },
  ABSORPTION_PEAKS_NM: {
    mandatory: false,
    section: "Optical properties",
    ordinal: 13,
    showInEditView: true,
  },
  STORAGE_SOLVENT: {
    mandatory: false,
    section: "Storage",
    ordinal: 14,
    showInEditView: true,
  },
  STORAGE_TEMPERATURE: {
    mandatory: true,
    section: "Storage",
    ordinal: 15,
    showInEditView: true,
  },
  EXPIRATION_DATE: {
    mandatory: false,
    section: "Storage",
    ordinal: 16,
    showInEditView: true,
  },
  DETECTOR_CHANNELS: {
    mandatory: false,
    section: "Measurement",
    ordinal: 17,
    showInEditView: true,
  },
  MEASUREMENT_TIMES: {
    mandatory: false,
    section: "Measurement",
    ordinal: 18,
    showInEditView: true,
  },
  MEASUREMENT_SETTINGS: {
    mandatory: false,
    section: "Measurement",
    ordinal: 19,
    showInEditView: true,
  },
  SPECTRUM_TABLE: {
    mandatory: false,
    section: "Measurement",
    ordinal: 20,
    showInEditView: true,
  },
  SYNONYMS: {
    mandatory: false,
    section: "Notes",
    ordinal: 21,
    showInEditView: true,
  },
  PROTOCOL_URL: {
    mandatory: false,
    section: "Notes",
    ordinal: 22,
    showInEditView: true,
  },
  PREPARATION_NOTES: {
    mandatory: false,
    section: "Notes",
    ordinal: 23,
    showInEditView: true,
  },
};

/** Property assignments of the QUANTUM_DOT object type, by ordinal. */
export const quantumDotAssignments: PropertyAssignment[] = (
  Object.keys(mockPropertyTypes) as MockPropertyCode[]
)
  .map((code) => ({
    propertyType: mockPropertyTypes[code],
    ...assignmentSettings[code],
  }))
  .sort((a, b) => a.ordinal - b.ordinal);

/** A fully filled QUANTUM_DOT object. */
export const quantumDotValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B1_001",
  "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "BATCH_001",
  "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE": "2026-02-12",
  "QUANTUM_DOT_SAMPLE.IS_VALIDATED": "true",
  "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "92",
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": "CDSE",
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "/LAB/QUANTUM_DOTS/PRECURSOR_017",
  "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL": "CDSE (CHEMICAL)",
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": "4.2",
  "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM": "595",
  "QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY": "0.87",
  "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY": "1.5e-3",
  "QUANTUM_DOT_SAMPLE.ABSORPTION_PEAKS_NM": ["412.5", "587.1"],
  "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT": "TOLUENE",
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": "-20",
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": "2026-09-29 22:00:00 +0000",
  "QUANTUM_DOT_SAMPLE.DETECTOR_CHANNELS": ["1", "2", "4"],
  "QUANTUM_DOT_SAMPLE.MEASUREMENT_TIMES": [
    "2026-02-13 08:15:00 +0000",
    "2026-02-13 13:40:00 +0000",
  ],
  "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS":
    '{"integrationTimeMs":200,"excitationNm":405,"filters":["LP450"]}',
  "QUANTUM_DOT_SAMPLE.SPECTRUM_TABLE": toSpreadsheetValue([
    ["nm", "counts"],
    ["590", "1204"],
    ["595", "1588"],
  ]),
  "QUANTUM_DOT_SAMPLE.SYNONYMS": ["QD-595", "Orange batch 1"],
  "QUANTUM_DOT_SAMPLE.PROTOCOL_URL":
    "https://protocols.example.org/qd/cdse-zns-v3",
  "QUANTUM_DOT_SAMPLE.PREPARATION_NOTES":
    "Hot injection at 300 °C.\nShell grown with ZnS in 4 cycles.\nWashed twice with ethanol.",
};

/**
 * A partly filled object: unset properties are absent or "" (openBIS treats
 * both as unset), and IS_VALIDATED is explicitly "false" (not unset).
 */
export const quantumDotValuesPartial: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B3_001",
  "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "BATCH_003",
  "QUANTUM_DOT_SAMPLE.IS_VALIDATED": "false",
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": "INP",
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": "3.8",
  "QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY": "",
  "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT": "CYCLOHEXANE",
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": "4",
  "QUANTUM_DOT_SAMPLE.ABSORPTION_PEAKS_NM": [],
};

/** A new object before the first input: nothing is set. */
export const quantumDotValuesNew: RawPropertyValues = {};

/**
 * Valid but extreme values for the codecs and the layout: long text,
 * unicode, numbers beyond 2^53, very small and very large reals.
 */
export const propertyEdgeCaseValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.SAMPLE_NAME":
    "QD_EXTREME_001_with_a_very_long_name_that_has_no_spaces_and_must_wrap_somewhere",
  "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "Ünïcödé — batch 测试 ✓",
  // Above Number.MAX_SAFE_INTEGER (2^53 − 1); openBIS INTEGER is a Java long.
  "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "9007199254740993",
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": "-273",
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": "0.000000012",
  "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM": "1.2345678901234567e3",
  "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY": "6.02214076E23",
};

/**
 * Stored values that do not parse for their data type. Fields show them
 * with an error and let the user correct them; they never crash or drop
 * them.
 */
export const propertyInvalidValues: RawPropertyValues = {
  // a list in a single-value VARCHAR property
  "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": ["QD_B1_001", "QD_B1_002"],
  // a decimal in an INTEGER property
  "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "92.5",
  // a unit inside the value
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": "-20 °C",
  // openBIS stores "." as decimal separator
  "QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY": "0,87",
  "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM": "n/a",
  // not a boolean
  "QUANTUM_DOT_SAMPLE.IS_VALIDATED": "yes",
  // not a term of the vocabulary
  "QUANTUM_DOT_SAMPLE.CORE_MATERIAL": "GAAS",
};

/**
 * The same kinds of values in native JSON form (numbers, booleans, epoch ms),
 * as the API's typed getters declare them. Codecs must accept both forms.
 */
export const propertyEdgeCaseValuesNative: RawPropertyValues = {
  // a VARCHAR sent as a JSON number
  "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": 1001,
  "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": 92,
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": -20,
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": 4.2,
  "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY": 1.5e-3,
  "QUANTUM_DOT_SAMPLE.IS_VALIDATED": false,
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": 1790719200000,
  "QUANTUM_DOT_SAMPLE.DETECTOR_CHANNELS": [1, 2, 4],
  "QUANTUM_DOT_SAMPLE.ABSORPTION_PEAKS_NM": [412.5, 587.1],
};
