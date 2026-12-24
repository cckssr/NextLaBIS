/**
 * Active infrared thermography of a quantum-dot LED under electrical load,
 * with array types, an ftp:// link (accepted by openBIS, rejected by our
 * codec) and assignments without a section or with an empty one.
 *
 * Property codes and labels adapted from bam-masterdata (BAMresearch/bam-masterdata), datamodel licensed CC BY 4.0, © Bundesanstalt für Materialforschung und -prüfung (BAM).
 */
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { commonUsers } from "../commonUsers";
import type { MockObjectType } from "./MockObjectType";

export const thermographySubframeTerms = [
  { code: "FULL_FRAME", label: "Full frame", official: true },
  { code: "HALF_FRAME", label: "Half frame", official: true },
  { code: "QUARTER_FRAME", label: "Quarter frame", official: true },
  { code: "ARBITRARY", label: "Arbitrary", official: true },
];

export const thermographyNucModeTerms = [
  {
    code: "BEFORE_ACQUISITION",
    label: "Before acquisition",
    description: "Performed before every individual acquisition.",
    official: true,
  },
  { code: "INITIAL", label: "Initial", official: true },
  { code: "RESTORE_SAVED", label: "Restore saved", official: true },
];

export const thermographySetupTerms = [
  { code: "REFLECTION", label: "Reflection", official: true },
  { code: "TRANSMISSION", label: "Transmission", official: true },
  { code: "INDETERMINED", label: "Indetermined", official: true },
];

export const thermographyType: MockObjectType = {
  code: "THERMOGRAPHY",
  description: "Infrared thermography measurement.",
  field: "Infrared thermography",
  assignments: [
    {
      propertyType: {
        code: "THERMOGRAPHY.TITLE",
        label: "Measurement title",
        dataType: "VARCHAR",
      },
      mandatory: true,
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.DEVICE",
        label: "Device under test",
        description: "QD-LED observed by the camera.",
        dataType: "OBJECT",
        objectTypeCode: "QD_LED",
      },
      mandatory: true,
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.INTEGRATION_TIME_US",
        label: "Integration time (µs)",
        description:
          "Duration over which the infrared detector integrates the signal for each frame.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Image acquisition",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.FRAME_RATE_HZ",
        label: "Frame rate (Hz)",
        description: "Number of image frames acquired per second.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Image acquisition",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.CAMERA_RESOLUTION_X_PX",
        label: "Camera resolution x (pixels)",
        dataType: "INTEGER",
      },
      mandatory: true,
      section: "Image acquisition",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.CAMERA_RESOLUTION_Y_PX",
        label: "Camera resolution y (pixels)",
        dataType: "INTEGER",
      },
      mandatory: true,
      section: "Image acquisition",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.SPECTRAL_RANGE_UM",
        label: "Spectral range (µm)",
        description: "Lower and upper wavelength limit of the camera.",
        dataType: "ARRAY_REAL",
      },
      mandatory: false,
      section: "Image acquisition",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.SUBFRAME_TYPE",
        label: "Subframe type",
        description:
          "Selection of the detector image area recorded during acquisition.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: thermographySubframeTerms,
      },
      mandatory: false,
      section: "Image acquisition",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.EMISSIVITY",
        label: "Emissivity (0–1)",
        description:
          "Emissivity assumed for converting radiation into temperature. It depends on material, surface finish, wavelength and viewing angle. Bare metal contacts have a low emissivity and appear far colder than they are, so the device is often coated with a thin black paint of known emissivity. A wrong value shifts all temperatures systematically.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Calibration and setup",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.NUC_APPLIED",
        label: "Non-uniformity correction applied",
        dataType: "BOOLEAN",
      },
      mandatory: true,
      section: "Calibration and setup",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.NUC_MODE",
        label: "Non-uniformity correction mode",
        description:
          "Procedure used to obtain or restore the detector non-uniformity correction.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: thermographyNucModeTerms,
      },
      mandatory: false,
      section: "Calibration and setup",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.THERMOGRAPHY_SETUP_CONFIGURATION",
        label: "Setup configuration",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: thermographySetupTerms,
      },
      mandatory: false,
      section: "Calibration and setup",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.FORWARD_CURRENT_MA",
        label: "Forward current (mA)",
        description: "Constant current driving the LED during the recording.",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Electrical load",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.FORWARD_VOLTAGE_V",
        label: "Forward voltage (V)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Electrical load",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.MAX_TEMPERATURE_C",
        label: "Maximum temperature (°C)",
        description: "Hottest pixel of the whole sequence.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.FRAME_TIMES",
        label: "Frame times",
        description: "Acquisition times of the evaluated frames.",
        dataType: "ARRAY_TIMESTAMP",
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.RAW_DATA_URL",
        label: "Raw data",
        description: "Archive of the recorded image sequence.",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.SPECIMEN_SURFACE_CONDITION",
        label: "Surface condition",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.RECORDING_START",
        label: "Recording start",
        description: "Moment the first frame of the sequence was acquired.",
        dataType: "TIMESTAMP",
      },
      mandatory: true,
      section: "Image acquisition",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.STEADY_STATE_AT",
        label:
          "Moment at which the device reached thermal steady state after the forward current was switched on",
        description:
          "First frame from which the hottest pixel changed by less than 0.1 K per minute.",
        dataType: "TIMESTAMP",
      },
      mandatory: true,
      section: "Results",
      ordinal: 20,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "THERMOGRAPHY.IMPORTED_AT",
        label: "Imported into the ELN",
        description: "Written by the script that imports the camera files.",
        dataType: "TIMESTAMP",
      },
      mandatory: false,
      section: "Results",
      ordinal: 21,
      showInEditView: true,
      plugin: { name: "THERMOGRAPHY_IMPORT", type: "MANAGED_PROPERTY" },
    },
  ],
  values: {
    QD_ST_IRT_001: {
      "THERMOGRAPHY.TITLE": "Hot-spot search on QD-LED 7 at 20 mA",
      "THERMOGRAPHY.DEVICE": "20251110120000000-7301",
      "THERMOGRAPHY.INTEGRATION_TIME_US": "1200.0",
      "THERMOGRAPHY.FRAME_RATE_HZ": "100.0",
      "THERMOGRAPHY.CAMERA_RESOLUTION_X_PX": "640",
      "THERMOGRAPHY.CAMERA_RESOLUTION_Y_PX": "512",
      "THERMOGRAPHY.SPECTRAL_RANGE_UM": [3.0, 5.0],
      "THERMOGRAPHY.SUBFRAME_TYPE": "FULL_FRAME",
      "THERMOGRAPHY.EMISSIVITY": "0.95",
      "THERMOGRAPHY.NUC_APPLIED": "true",
      "THERMOGRAPHY.NUC_MODE": "BEFORE_ACQUISITION",
      "THERMOGRAPHY.THERMOGRAPHY_SETUP_CONFIGURATION": "REFLECTION",
      "THERMOGRAPHY.FORWARD_CURRENT_MA": "20.0",
      "THERMOGRAPHY.FORWARD_VOLTAGE_V": "3.4",
      "THERMOGRAPHY.MAX_TEMPERATURE_C": "61.8",
      "THERMOGRAPHY.FRAME_TIMES": [
        "2026-01-20 13:05:00 +0000",
        "2026-01-20 13:05:10 +0000",
        "2026-01-20 13:06:00 +0000",
        "2026-01-20 13:10:00 +0000",
      ],
      "THERMOGRAPHY.RAW_DATA_URL":
        "ftp://ftp.example.org/irt/QD_ST_IRT_001.zip",
      "THERMOGRAPHY.SPECIMEN_SURFACE_CONDITION":
        "Thin black paint on the emitting face.\nContacts left uncoated.",
      "THERMOGRAPHY.RECORDING_START": "2026-01-20 14:05:00 +0100",
      "THERMOGRAPHY.STEADY_STATE_AT": "2026-01-20 13:09:30 +0000",
      "THERMOGRAPHY.IMPORTED_AT": "2026-01-21 09:45:00 +0000",
    },
    QD_ST_IRT_002: {
      "THERMOGRAPHY.TITLE": "Reference recording without coating",
      "THERMOGRAPHY.DEVICE": "20251110120000000-7301",
      "THERMOGRAPHY.FRAME_RATE_HZ": "50.0",
      "THERMOGRAPHY.CAMERA_RESOLUTION_X_PX": "640",
      "THERMOGRAPHY.CAMERA_RESOLUTION_Y_PX": "512",
      "THERMOGRAPHY.EMISSIVITY": "0.6",
      "THERMOGRAPHY.NUC_APPLIED": "false",
      "THERMOGRAPHY.FORWARD_CURRENT_MA": "5.0",
      "THERMOGRAPHY.RECORDING_START": "2026-02-18 16:00:00 +0100",
      "THERMOGRAPHY.STEADY_STATE_AT": "2026-02-18 15:06:00 +0000",
    },
  },
  invalidValues: {
    "THERMOGRAPHY.EMISSIVITY": "0,95",
    "THERMOGRAPHY.CAMERA_RESOLUTION_X_PX": "640 px",
    "THERMOGRAPHY.NUC_MODE": "NEVER",
    "THERMOGRAPHY.RAW_DATA_URL": "on the camera SD card",
    "THERMOGRAPHY.DEVICE": "LED number 7",
  },
  objects: [
    {
      kind: "OBJECT",
      code: "QD_ST_IRT_001",
      permId: "20260120130000000-6201" as OpenbisPermId,
      description: "IR thermography of a QD-LED under 20 mA load",
      registratedBy: commonUsers.sophiaDavis,
      modifiedBy: commonUsers.charlesLi,
      registrationDate: new Date("2026-01-20T13:00:00Z"),
      modificationDate: new Date("2026-01-21T09:45:00Z"),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_STABILITY_TEST",
      objectType: "THERMOGRAPHY",
      tags: ["thermography", "qd-led"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    },
    {
      kind: "OBJECT",
      code: "QD_ST_IRT_002",
      permId: "20260218151000000-6202" as OpenbisPermId,
      description: "Low-current reference recording of the same QD-LED",
      registratedBy: commonUsers.sophiaDavis,
      modifiedBy: commonUsers.sophiaDavis,
      registrationDate: new Date("2026-02-18T15:10:00Z"),
      modificationDate: new Date("2026-02-18T15:10:00Z"),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_STABILITY_TEST",
      objectType: "THERMOGRAPHY",
      tags: ["thermography"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    },
  ],
  referenceObjects: [
    {
      permId: "20251110120000000-7301",
      identifier: "/LAB/QUANTUM_DOTS/QD_LED_007",
      code: "QD_LED_007",
      objectTypeCode: "QD_LED",
      name: "CdSe/ZnS QD-LED 7",
    },
  ],
};
