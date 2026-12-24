/**
 * SQUID magnetometry of Mn-doped CdSe quantum dots: hysteresis loops and
 * ZFC/FC curves. Covers many mandatory properties, negative and E-notation
 * REALs, array types, JSON and a multi-value OBJECT reference.
 */
import type { OpenbisObject, OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { VocabularyTerm } from "@/lib/properties/model";
import { commonUsers } from "../commonUsers";
import type { MockObjectType } from "./MockObjectType";

export const magnetometryModeTerms: VocabularyTerm[] = [
  { code: "DC", label: "DC magnetization", official: true },
  {
    code: "VSM",
    label: "Vibrating sample magnetometry (VSM)",
    description: "Fast field sweeps with a vibrating sample head.",
    official: true,
  },
  {
    code: "AC_SUSCEPTIBILITY",
    label: "AC susceptibility χ′, χ″",
    official: true,
  },
  {
    code: "ZFC",
    label: "Zero-field cooled (ZFC)",
    description: "Cooled without field, measured on warming.",
    official: true,
  },
  {
    code: "FC",
    label: "Field cooled (FC)",
    description: "Cooled in the measuring field.",
    official: true,
  },
];

const MN_DOPED_DOTS = "20240115094015004-5004";
const BARE_CORE_DOTS = "20240115094000003-5003";

export const magnetometryType: MockObjectType = {
  code: "MAGNETOMETRY",
  description: "SQUID magnetometry run on one or more quantum dot objects.",
  field: "Magnetism",
  assignments: [
    {
      propertyType: { code: "NAME", label: "Name", dataType: "VARCHAR" },
      mandatory: true,
      section: "General",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.MEASUREMENT_DATE",
        label: "Measurement date",
        dataType: "DATE",
      },
      mandatory: true,
      section: "General",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.MEASUREMENT_MODE",
        label: "Measurement mode",
        description: "Measurement protocol of the magnetometer.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: magnetometryModeTerms,
      },
      mandatory: true,
      section: "General",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.MEASURED_OBJECTS",
        label: "Measured quantum dots",
        description: "Quantum dot objects that were in the capsule.",
        dataType: "OBJECT",
        objectTypeCode: "QUANTUM_DOT_SAMPLE",
        multiValue: true,
      },
      mandatory: true,
      section: "General",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.SPECIMEN_MASS_MG",
        label: "Specimen mass (mg)",
        description: "Mass of dried powder in the gelatin capsule.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.TEMPERATURE_K",
        label: "Temperature (K)",
        description:
          "Temperature of the field sweep, or the lowest temperature of a ZFC/FC curve.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.FIELD_MIN_T",
        label: "Minimum magnetic field (T)",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.FIELD_MAX_T",
        label: "Maximum magnetic field (T)",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.FIELD_POINTS_T",
        label: "Field points (T)",
        description: "Set points of the field sweep, in sweep order.",
        dataType: "ARRAY_REAL",
      },
      mandatory: false,
      section: "Measurement conditions",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.SCANS_PER_POINT",
        label: "Scans per point",
        dataType: "ARRAY_INTEGER",
      },
      mandatory: false,
      section: "Measurement conditions",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.COOLING_FIELD_MT",
        label:
          "Cooling field applied from room temperature down to the measurement temperature (mT)",
        description: "Zero for a zero-field cooled run.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.TRAINING_CYCLES",
        label:
          "Number of training field cycles until the hysteresis loop stopped drifting (cycles)",
        description: "Full field sweeps run before the recorded one.",
        dataType: "INTEGER",
      },
      mandatory: true,
      section: "Measurement conditions",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.COERCIVE_FIELD_MT",
        label: "Coercive field (mT)",
        description: "Half width of the hysteresis loop at zero magnetization.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.SATURATION_EMU_G",
        label: "Saturation magnetization (emu/g)",
        description:
          "Magnetization at the maximum field after background correction. The diamagnetic contribution of the CdSe host and of the capsule is linear in the field and is subtracted by fitting the high-field slope. A remaining paramagnetic contribution of isolated Mn²⁺ ions means the value can still rise slightly with the field. Compare values only between runs with the same temperature and field range.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.REMANENCE_EMU_G",
        label: "Remanent magnetization (emu/g)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.BLOCKING_TEMPERATURE_K",
        label: "Blocking temperature (K)",
        description: "Maximum of the ZFC curve.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.BACKGROUND_MOMENT_EMU",
        label: "Holder background moment (emu)",
        description: "Moment of the empty capsule and straw at 1 T.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.BACKGROUND_CORRECTED",
        label: "Background corrected",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Results",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.SEQUENCE_SUMMARY",
        label: "Sequence file summary",
        description: "Steps of the magnetometer sequence file.",
        dataType: "JSON",
      },
      mandatory: false,
      section: "Raw data",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "MAGNETOMETRY.DATA_POINTS",
        label: "Recorded data points",
        description: "Counted by openBIS from the raw data file.",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Raw data",
      ordinal: 20,
      showInEditView: true,
      plugin: { name: "COUNT_RAW_DATA_POINTS", type: "DYNAMIC_PROPERTY" },
    },
  ],
  values: {
    QD_EC_SQUID_001: {
      NAME: "Mn:CdSe hysteresis at 5 K",
      "MAGNETOMETRY.MEASUREMENT_DATE": "2025-11-18",
      "MAGNETOMETRY.MEASUREMENT_MODE": "VSM",
      "MAGNETOMETRY.MEASURED_OBJECTS": [MN_DOPED_DOTS, BARE_CORE_DOTS],
      "MAGNETOMETRY.SPECIMEN_MASS_MG": "0.0125",
      "MAGNETOMETRY.TEMPERATURE_K": "5.0",
      "MAGNETOMETRY.FIELD_MIN_T": "-7.0",
      "MAGNETOMETRY.FIELD_MAX_T": "7.0",
      "MAGNETOMETRY.FIELD_POINTS_T": [
        7.0, 3.0, 1.0, 0.1, 0.0, -0.1, -1.0, -3.0, -7.0,
      ],
      "MAGNETOMETRY.SCANS_PER_POINT": [2, 2, 3, 5, 5, 5, 3, 2, 2],
      "MAGNETOMETRY.COERCIVE_FIELD_MT": "12.5",
      "MAGNETOMETRY.SATURATION_EMU_G": "2.4",
      "MAGNETOMETRY.REMANENCE_EMU_G": "0.18",
      "MAGNETOMETRY.BLOCKING_TEMPERATURE_K": "8.5",
      "MAGNETOMETRY.BACKGROUND_MOMENT_EMU": "-2.5E-7",
      "MAGNETOMETRY.BACKGROUND_CORRECTED": "true",
      "MAGNETOMETRY.SEQUENCE_SUMMARY":
        '{"sequence":"MnCdSe_loop_5K.seq","steps":[{"set":"temperature","value_K":5.0},{"sweep":"field","from_T":7.0,"to_T":-7.0,"rate_mT_s":10}],"points":180}',
      "MAGNETOMETRY.COOLING_FIELD_MT": "1000.0",
      "MAGNETOMETRY.TRAINING_CYCLES": "3",
      "MAGNETOMETRY.DATA_POINTS": "180",
    },
    QD_EC_SQUID_002: {
      NAME: "Mn:CdSe ZFC/FC at 10 mT",
      "MAGNETOMETRY.MEASUREMENT_DATE": "2026-01-22",
      "MAGNETOMETRY.MEASUREMENT_MODE": "ZFC",
      "MAGNETOMETRY.MEASURED_OBJECTS": [MN_DOPED_DOTS],
      "MAGNETOMETRY.SPECIMEN_MASS_MG": "0.0098",
      "MAGNETOMETRY.TEMPERATURE_K": "1.8",
      "MAGNETOMETRY.FIELD_MIN_T": "0.0",
      "MAGNETOMETRY.FIELD_MAX_T": "0.01",
      "MAGNETOMETRY.BLOCKING_TEMPERATURE_K": "7.9",
      "MAGNETOMETRY.BACKGROUND_CORRECTED": "false",
      "MAGNETOMETRY.COOLING_FIELD_MT": "0.0",
      "MAGNETOMETRY.TRAINING_CYCLES": "0",
    },
  },
  invalidValues: {
    "MAGNETOMETRY.TEMPERATURE_K": "5 K",
    "MAGNETOMETRY.COERCIVE_FIELD_MT": "12,5",
    "MAGNETOMETRY.MEASUREMENT_MODE": "TORQUE",
    "MAGNETOMETRY.MEASURED_OBJECTS": ["the Mn-doped batch"],
    "MAGNETOMETRY.SEQUENCE_SUMMARY": '{"sequence": "loop.seq",',
  },
  objects: (
    [
      [
        "QD_EC_SQUID_001",
        "20251118093000001-9201",
        "SQUID hysteresis loop of Mn-doped CdSe quantum dots at 5 K",
        "2025-11-18T09:30:00Z",
      ],
      [
        "QD_EC_SQUID_002",
        "20260122101500002-9202",
        "ZFC/FC magnetization of Mn-doped CdSe quantum dots",
        "2026-01-22T10:15:00Z",
      ],
    ] as const
  ).map(
    ([code, permId, description, date]): OpenbisObject => ({
      kind: "OBJECT",
      code,
      permId: permId as OpenbisPermId,
      description,
      registratedBy: commonUsers.sophiaDavis,
      modifiedBy: commonUsers.charlesLi,
      registrationDate: new Date(date),
      modificationDate: new Date(date),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_ELECTRONIC_CHAR",
      objectType: "MAGNETOMETRY",
      tags: ["SQUID", "magnetometry", "Mn-doped"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    }),
  ),
  referenceObjects: [
    {
      permId: MN_DOPED_DOTS,
      identifier: "/LAB/QUANTUM_DOTS/QD_B1_004",
      code: "QD_B1_004",
      objectTypeCode: "QUANTUM_DOT_SAMPLE",
      name: "Mn-doped CdSe quantum dots",
    },
    {
      permId: BARE_CORE_DOTS,
      identifier: "/LAB/QUANTUM_DOTS/QD_B1_003",
      code: "QD_B1_003",
      objectTypeCode: "QUANTUM_DOT_SAMPLE",
      name: "Bare CdSe core, undoped control",
    },
  ],
};
