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
  code: "EXPERIMENTAL_STEP.THERMOGRAPHY",
  description: "Infrared thermography measurement.",
  field: "Infrared thermography",
  assignments: [
    {
      propertyType: {
        code: "IRT_TITLE",
        label: "Measurement title",
        dataType: "VARCHAR",
      },
      mandatory: true,
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "IRT_DEVICE",
        label: "Device under test",
        description: "QD-LED observed by the camera.",
        dataType: "OBJECT",
        objectTypeCode: "DEVICE.QD_LED",
      },
      mandatory: true,
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INTEGRATION_TIME_US",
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
        code: "FRAME_RATE_HZ",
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
        code: "CAMERA_RESOLUTION_X_PX",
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
        code: "CAMERA_RESOLUTION_Y_PX",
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
        code: "SPECTRAL_RANGE_UM",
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
        code: "SUBFRAME_TYPE",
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
        code: "EMISSIVITY",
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
        code: "NUC_APPLIED",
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
        code: "NUC_MODE",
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
        code: "THERMOGRAPHY_SETUP_CONFIGURATION",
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
        code: "FORWARD_CURRENT_MA",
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
        code: "FORWARD_VOLTAGE_V",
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
        code: "MAX_TEMPERATURE_C",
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
        code: "FRAME_TIMES",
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
        code: "RAW_DATA_URL",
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
        code: "SPECIMEN_SURFACE_CONDITION",
        label: "Surface condition",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      ordinal: 18,
      showInEditView: true,
    },
  ],
  values: {
    QD_ST_IRT_001: {
      IRT_TITLE: "Hot-spot search on QD-LED 7 at 20 mA",
      IRT_DEVICE: "20251110120000000-7301",
      INTEGRATION_TIME_US: "1200.0",
      FRAME_RATE_HZ: "100.0",
      CAMERA_RESOLUTION_X_PX: "640",
      CAMERA_RESOLUTION_Y_PX: "512",
      SPECTRAL_RANGE_UM: [3.0, 5.0],
      SUBFRAME_TYPE: "FULL_FRAME",
      EMISSIVITY: "0.95",
      NUC_APPLIED: "true",
      NUC_MODE: "BEFORE_ACQUISITION",
      THERMOGRAPHY_SETUP_CONFIGURATION: "REFLECTION",
      FORWARD_CURRENT_MA: "20.0",
      FORWARD_VOLTAGE_V: "3.4",
      MAX_TEMPERATURE_C: "61.8",
      FRAME_TIMES: [
        "2026-01-20 13:05:00 +0000",
        "2026-01-20 13:05:10 +0000",
        "2026-01-20 13:06:00 +0000",
        "2026-01-20 13:10:00 +0000",
      ],
      RAW_DATA_URL: "ftp://ftp.example.org/irt/QD_ST_IRT_001.zip",
      SPECIMEN_SURFACE_CONDITION:
        "Thin black paint on the emitting face.\nContacts left uncoated.",
    },
    QD_ST_IRT_002: {
      IRT_TITLE: "Reference recording without coating",
      IRT_DEVICE: "20251110120000000-7301",
      FRAME_RATE_HZ: "50.0",
      CAMERA_RESOLUTION_X_PX: "640",
      CAMERA_RESOLUTION_Y_PX: "512",
      EMISSIVITY: "0.6",
      NUC_APPLIED: "false",
      FORWARD_CURRENT_MA: "5.0",
    },
  },
  invalidValues: {
    EMISSIVITY: "0,95",
    CAMERA_RESOLUTION_X_PX: "640 px",
    NUC_MODE: "NEVER",
    RAW_DATA_URL: "on the camera SD card",
    IRT_DEVICE: "LED number 7",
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
      objectType: "EXPERIMENTAL_STEP.THERMOGRAPHY",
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
      objectType: "EXPERIMENTAL_STEP.THERMOGRAPHY",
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
      objectTypeCode: "DEVICE.QD_LED",
      name: "CdSe/ZnS QD-LED 7",
    },
  ],
};
