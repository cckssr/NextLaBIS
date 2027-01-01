/**
 * Electrical characterization of quantum-dot devices: I-V, FET, C-V and
 * 1/f noise. Variants: RANGES pattern, DYNAMIC_PROPERTY plugin, tiny and
 * huge REALs, ARRAY_REAL, JSON and a restricted OBJECT reference.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { MockObjectType } from "./MockObjectType";

export const electricalMeasurementTerms: VocabularyTerm[] = [
  { code: "IV", label: "Current–voltage (I-V)", official: true },
  {
    code: "FET_TRANSFER",
    label: "FET transfer and output curves",
    official: true,
  },
  { code: "CV", label: "Capacitance–voltage (C-V)", official: true },
  { code: "NOISE", label: "Low-frequency (1/f) noise", official: true },
];

export const sourceMeasureUnitObjects: ObjectReferenceOption[] = [
  {
    permId: "20250911083000101-9101",
    identifier: "/LAB/EQUIPMENT/SMU_01",
    code: "SMU_01",
    objectTypeCode: "SOURCE_MEASURE_UNIT",
    name: "Dual-channel source measure unit, probe station",
  },
  {
    permId: "20251106141500102-9102",
    identifier: "/LAB/EQUIPMENT/SMU_02",
    code: "SMU_02",
    objectTypeCode: "SOURCE_MEASURE_UNIT",
    name: "Low-noise source measure unit",
  },
];

export const electricalCharacterizationType: MockObjectType = {
  code: "ELECTRICAL_CHARACTERIZATION",
  description: "Electrical measurement of one device on a probe station.",
  field: "Solid-state physics / electronics",
  assignments: [
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE",
        label: "Measurement type",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: electricalMeasurementTerms,
      },
      mandatory: true,
      section: "Measurement",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.START_TIME",
        label: "Start of measurement",
        description: "Time the first sweep started (UTC).",
        dataType: "TIMESTAMP",
      },
      mandatory: true,
      section: "Measurement",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.ILLUMINATED",
        label: "Illuminated",
        description:
          "The device was measured under illumination instead of in the dark.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.TEMPERATURE",
        label: "Temperature (K)",
        description: "Stage temperature of the probe station.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.DEVICE_ID",
        label: "Device ID",
        description: "Position of the device on the chip, e.g. C3-D07.",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "Device",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.CHANNEL_LENGTH",
        label: "Channel length (µm)",
        description: "Distance between source and drain electrodes.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Device",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.CHANNEL_WIDTH",
        label: "Channel width (µm)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Device",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.OXIDE_CAPACITANCE",
        label: "Gate oxide capacitance (F/cm²)",
        description: "Areal capacitance of the gate dielectric.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Device",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC",
        label:
          "Source and drain contacts confirmed as ohmic in a two-terminal check before the sweep",
        description:
          "A linear I-V curve between source and drain without a Schottky kink.",
        dataType: "BOOLEAN",
      },
      mandatory: true,
      section: "Device",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.SMU",
        label: "Source measure unit",
        description: "Instrument that sourced and measured the signals.",
        dataType: "OBJECT",
        objectTypeCode: "SOURCE_MEASURE_UNIT",
      },
      mandatory: true,
      section: "Sweep and instrument",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.GATE_VOLTAGE",
        label: "Gate voltage (V)",
        description:
          "Largest gate bias of the run; the server accepts -100 V to 100 V.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Sweep and instrument",
      ordinal: 11,
      showInEditView: true,
      pattern: "-100-100",
      patternType: "RANGES",
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS",
        label: "Voltage sweep points (V)",
        description:
          "Set points of the voltage sweep in the order they were applied.",
        dataType: "ARRAY_REAL",
      },
      mandatory: false,
      section: "Sweep and instrument",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_CURRENT",
        label: "Compliance current (A)",
        description: "Current limit of the source that protects the device.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Sweep and instrument",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.SMU_SETTINGS",
        label: "Instrument settings",
        description: "SMU channel configuration as sent to the instrument.",
        dataType: "JSON",
      },
      mandatory: false,
      section: "Sweep and instrument",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.MOBILITY",
        label: "Field-effect mobility (cm²/(V·s))",
        description:
          "Computed from the slope of the linear region of the transfer curve. The server script uses the channel length, the channel width, the drain voltage and the gate oxide capacitance. Contact resistance is not corrected, so the value is a lower bound for short channels.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
      plugin: {
        name: "MOBILITY_FROM_TRANSFER_CURVE",
        type: "DYNAMIC_PROPERTY",
      },
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.ON_OFF_RATIO",
        label: "On/off ratio",
        description: "Ratio of the maximum to the minimum drain current.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.OFF_RESISTANCE",
        label: "Off-state resistance (Ω)",
        description: "Source–drain resistance with the channel switched off.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_REACHED",
        label: "Compliance limit reached",
        description:
          "Computed by openBIS from the current data and the compliance current.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Results",
      ordinal: 18,
      showInEditView: true,
      plugin: { name: "COMPLIANCE_CHECK", type: "DYNAMIC_PROPERTY" },
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.NOISE_DENSITY",
        label: "Noise spectral density at 1 Hz (V²/Hz)",
        description: "Voltage noise power density referred to the input.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "ELECTRICAL_CHARACTERIZATION.REMARKS",
        label: "Remarks",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Results",
      ordinal: 20,
      showInEditView: true,
    },
  ],
  values: {
    QD_EC_IVD_001: {
      "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE": "IV",
      "ELECTRICAL_CHARACTERIZATION.START_TIME": "2025-11-12 09:30:00 +0000",
      "ELECTRICAL_CHARACTERIZATION.ILLUMINATED": "true",
      "ELECTRICAL_CHARACTERIZATION.TEMPERATURE": "300.0",
      "ELECTRICAL_CHARACTERIZATION.DEVICE_ID": "A1-D02",
      "ELECTRICAL_CHARACTERIZATION.SMU": "20250911083000101-9101",
      "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS": [-2.0, -1.0, 0.0, 1.0, 2.0],
      "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_CURRENT": "1.0E-9",
      "ELECTRICAL_CHARACTERIZATION.SMU_SETTINGS":
        '{"channels":[{"id":"SMU1","mode":"voltage","nplc":10}]}',
      "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC": "true",
      "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_REACHED": "false",
    },
    QD_EC_TRANSISTOR_001: {
      "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE": "FET_TRANSFER",
      "ELECTRICAL_CHARACTERIZATION.START_TIME": "2025-12-03 13:15:00 +0000",
      "ELECTRICAL_CHARACTERIZATION.ILLUMINATED": "false",
      "ELECTRICAL_CHARACTERIZATION.TEMPERATURE": "295.0",
      "ELECTRICAL_CHARACTERIZATION.DEVICE_ID": "C3-D07",
      "ELECTRICAL_CHARACTERIZATION.CHANNEL_LENGTH": "5.0",
      "ELECTRICAL_CHARACTERIZATION.CHANNEL_WIDTH": "1000.0",
      "ELECTRICAL_CHARACTERIZATION.OXIDE_CAPACITANCE": "1.15E-8",
      "ELECTRICAL_CHARACTERIZATION.SMU": "20250911083000101-9101",
      "ELECTRICAL_CHARACTERIZATION.GATE_VOLTAGE": "60.0",
      "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS": [
        -60.0, -40.0, -20.0, 0.0, 20.0, 40.0, 60.0,
      ],
      "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_CURRENT": "1.0E-4",
      "ELECTRICAL_CHARACTERIZATION.SMU_SETTINGS":
        '{"channels":[{"id":"SMU1","terminal":"gate","mode":"voltage","nplc":1},{"id":"SMU2","terminal":"drain","mode":"voltage","levelV":5.0,"nplc":1}],"sweepDelayMs":100}',
      "ELECTRICAL_CHARACTERIZATION.MOBILITY": "0.35",
      "ELECTRICAL_CHARACTERIZATION.ON_OFF_RATIO": "1.0E7",
      "ELECTRICAL_CHARACTERIZATION.NOISE_DENSITY": "3.2E-13",
      "ELECTRICAL_CHARACTERIZATION.REMARKS":
        "Annealed at 150 °C in N₂ before the measurement.\nSmall clockwise hysteresis.",
      "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC": "true",
      "ELECTRICAL_CHARACTERIZATION.OFF_RESISTANCE": "1588000.5",
      "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_REACHED": "true",
    },
    QD_EC_CAPACITANCE: {
      "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE": "CV",
      "ELECTRICAL_CHARACTERIZATION.START_TIME": "2026-01-08 10:00:00 +0000",
      "ELECTRICAL_CHARACTERIZATION.DEVICE_ID": "B2-MOS1",
      "ELECTRICAL_CHARACTERIZATION.OXIDE_CAPACITANCE": "3.45E-8",
      "ELECTRICAL_CHARACTERIZATION.SMU": "20251106141500102-9102",
      "ELECTRICAL_CHARACTERIZATION.GATE_VOLTAGE": "-10.0",
      "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS": [-10.0, -5.0, 0.0, 5.0, 10.0],
      "ELECTRICAL_CHARACTERIZATION.SMU_SETTINGS":
        '{"acAmplitudeMv":30,"frequenciesHz":[1000,1000000]}',
      "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC": "false",
    },
    QD_EC_NOISE: {
      "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE": "NOISE",
      "ELECTRICAL_CHARACTERIZATION.START_TIME": "2026-02-17 15:45:00 +0000",
      "ELECTRICAL_CHARACTERIZATION.ILLUMINATED": "false",
      "ELECTRICAL_CHARACTERIZATION.DEVICE_ID": "C3-D07",
      "ELECTRICAL_CHARACTERIZATION.SMU": "20251106141500102-9102",
      "ELECTRICAL_CHARACTERIZATION.NOISE_DENSITY": "3.2E-17",
      "ELECTRICAL_CHARACTERIZATION.REMARKS": "Battery-biased, shielded box.",
      "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC": "true",
    },
  },
  invalidValues: {
    "ELECTRICAL_CHARACTERIZATION.GATE_VOLTAGE": "2,5",
    "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_CURRENT": "1 nA",
    "ELECTRICAL_CHARACTERIZATION.SMU": "Keithley on bench 2",
    "ELECTRICAL_CHARACTERIZATION.MEASUREMENT_TYPE": "HALL",
    "ELECTRICAL_CHARACTERIZATION.SMU_SETTINGS": '{"channels":[',
  },
  referenceObjects: sourceMeasureUnitObjects,
};
