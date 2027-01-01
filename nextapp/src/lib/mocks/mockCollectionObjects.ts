/**
 * Extensive mock data for OpenBIS Objects (formerly Samples) within Collections.
 * Includes multiple objects with different property types for testing edge cases.
 * These objects are tied to collections from mockCollection.ts
 */

import type { EntityRef, OpenbisObject } from "@/lib/model/OpenBISModel";
import { mockObject, permId } from "./entityBuilders";
import { commonUsers } from "./commonUsers";
import { qdCharProject, findMockCollection } from "./mockCollection";
import { elnEntry2010Type } from "./objectTypes/elnEntry2010";
import { magnetometryType } from "./objectTypes/magnetometry";
import { scintillationType } from "./objectTypes/scintillation";
import { tensileTestType } from "./objectTypes/tensileTest";
import { thermographyType } from "./objectTypes/thermography";

// Extract collection references from mockCollection
const qdBatch001 = findMockCollection("QD_BATCH_001");
const qdBatch002 = findMockCollection("QD_BATCH_002");
const qdHeterostructure = findMockCollection("QD_HETEROSTRUCTURE");
const qdOpticalProps = findMockCollection("QD_OPTICAL_PROPS");
const qdElectronicChar = findMockCollection("QD_ELECTRONIC_CHAR");
const qdMorphology = findMockCollection("QD_MORPHOLOGY");
const qdThermalAnalysis = findMockCollection("QD_THERMAL_ANALYSIS");
const qdControlSamples = findMockCollection("QD_CONTROL_SAMPLES");
const qdScreening = findMockCollection("QD_SCREENING");

/** Reference to another object of the project, for parents. */
const qdObjectRef = (id: string, code: string): EntityRef<"OBJECT"> => ({
  kind: "OBJECT",
  permId: permId(id),
  code,
  identifier: `${qdCharProject.identifier}/${code}`,
});

/**
 * Objects from QD_BATCH_001 collection
 * Testing: basic properties, varying creation dates, different states
 */
export const qd_batch_001_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_001",
      permId: permId("20240115093015001-5001"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.bobSmith,
      registrationDate: new Date("2024-01-15T09:30:15Z"),
      modificationDate: new Date("2024-12-10T14:20:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["synthesis-v1", "tested", "archived"],
      parents: [
        {
          kind: "OBJECT",
          permId: permId("20260110101500017-7017"),
          code: "PRECURSOR_017",
          identifier: "/LAB/QUANTUM_DOTS/PRECURSOR_017",
        },
      ],
      container: null,
      components: [],
    },
  ),
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_002",
      permId: permId("20240115093045002-5002"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-01-15T09:30:45Z"),
      modificationDate: new Date("2024-12-09T10:15:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["shell-optimization", "high-quality"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_003",
      permId: permId("20240115094000003-5003"),
      registrator: commonUsers.bobSmith,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-01-15T09:40:00Z"),
      modificationDate: new Date("2024-12-08T16:30:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["control", "reference"],
    },
  ),
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_004",
      permId: permId("20240115094015004-5004"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.bobSmith,
      registrationDate: new Date("2024-01-15T09:40:15Z"),
      modificationDate: new Date("2024-12-07T11:45:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["doped", "magnetic", "experimental"],
    },
  ),
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_005",
      permId: permId("20240115094030005-5005"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-01-15T09:40:30Z"),
      modificationDate: new Date("2024-12-10T13:20:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["heterostructure", "graded-interface"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdBatch001 },
    {
      code: "QD_B1_006",
      permId: permId("20240115094045006-5006"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-01-15T09:40:45Z"),
      modificationDate: new Date("2024-12-09T15:10:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["purified", "solvent-dispersed"],
    },
  ),
];

/**
 * Objects from QD_BATCH_002 collection
 * Testing: PbS quantum dots, various size distributions
 */
export const qd_batch_002_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdBatch002 },
    {
      code: "QD_B2_001",
      permId: permId("20240202145530001-5007"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-02-02T14:55:30Z"),
      modificationDate: new Date("2024-12-08T11:45:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["PbS", "size-3.5nm", "temperature-room"],
    },
  ),
  mockObject(
    { collection: qdBatch002 },
    {
      code: "QD_B2_002",
      permId: permId("20240202145600002-5008"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.bobSmith,
      registrationDate: new Date("2024-02-02T14:56:00Z"),
      modificationDate: new Date("2024-12-08T11:50:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["PbS", "size-3.5nm", "temperature-4K", "cryogenic"],
      frozenForParents: true,
    },
  ),
  mockObject(
    { collection: qdBatch002 },
    {
      code: "QD_B2_003",
      permId: permId("20240202145630003-5009"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-02-02T14:56:30Z"),
      modificationDate: new Date("2024-12-08T11:55:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["PbS", "size-4.5nm"],
    },
  ),
  mockObject(
    { collection: qdBatch002 },
    {
      code: "QD_B2_004",
      permId: permId("20240202145700004-5010"),
      registrator: commonUsers.janeDoe,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-02-02T14:57:00Z"),
      modificationDate: new Date("2024-12-08T12:00:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["PbS", "size-5.5nm"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdBatch002 },
    {
      code: "QD_B2_005",
      permId: permId("20240202145730005-5011"),
      registrator: commonUsers.janeDoe,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-02-02T14:57:30Z"),
      modificationDate: new Date("2024-12-08T12:05:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["PbS/PbSe", "type-II", "NIR"],
    },
  ),
];

/**
 * Objects from QD_HETEROSTRUCTURE collection
 * Testing: complex compositions, multiple tags, parent-child relationships
 */
export const qd_heterostructure_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdHeterostructure },
    {
      code: "QD_HS_001",
      permId: permId("20240310102245001-5012"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-03-10T10:22:45Z"),
      modificationDate: new Date("2024-12-12T16:10:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: [
        "heterostructure",
        "gradient",
        "CdSe-core",
        "CdS-gradient",
        "ZnS-shell",
      ],
    },
  ),
  mockObject(
    { collection: qdHeterostructure },
    {
      code: "QD_HS_002",
      permId: permId("20240310102300002-5013"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-03-10T10:23:00Z"),
      modificationDate: new Date("2024-12-12T16:15:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: [
        "heterostructure",
        "step",
        "CdSe-core",
        "CdS-shell",
        "thick-shell",
      ],
      parents: [
        qdObjectRef("20240115093015001-5001", "QD_B1_001"),
        qdObjectRef("20240310102330004-5015", "QD_HS_004"),
      ],
    },
  ),
  mockObject(
    { collection: qdHeterostructure },
    {
      code: "QD_HS_003",
      permId: permId("20240310102315003-5014"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-03-10T10:23:15Z"),
      modificationDate: new Date("2024-12-12T16:20:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["heterostructure", "InP", "ZnS", "green-emission"],
      frozenForDatasets: true,
      frozenForChildren: true,
      parents: [qdObjectRef("20240310102330004-5015", "QD_HS_004")],
    },
  ),
  mockObject(
    { collection: qdHeterostructure },
    {
      code: "QD_HS_004",
      permId: permId("20240310102330004-5015"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-03-10T10:23:30Z"),
      modificationDate: new Date("2024-12-12T16:25:00Z"),
      type: { code: "QUANTUM_DOT_SAMPLE" },
      tags: ["heterostructure", "type-II", "CdTe", "CdSe", "indirect-gap"],
    },
  ),
];

/**
 * Objects from QD_OPTICAL_PROPS collection
 * Testing: objects with very detailed descriptions, multiple measurement types
 */
export const qd_optical_props_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdOpticalProps },
    {
      code: "QD_OP_ABS_001",
      permId: permId("20240515081300001-5016"),
      registrator: commonUsers.sophiaDavis,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-05-15T08:13:00Z"),
      modificationDate: new Date("2024-12-01T13:55:00Z"),
      type: { code: "OPTICAL_SPECTROSCOPY" },
      tags: ["absorption", "UV-Vis", "NIR", "spectroscopy"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdOpticalProps },
    {
      code: "QD_OP_FL_001",
      permId: permId("20240515081330002-5017"),
      registrator: commonUsers.sophiaDavis,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-05-15T08:13:30Z"),
      modificationDate: new Date("2024-12-01T14:00:00Z"),
      type: { code: "OPTICAL_SPECTROSCOPY" },
      tags: ["fluorescence", "lifetime", "quantum-yield", "spectroscopy"],
    },
  ),
  mockObject(
    { collection: qdOpticalProps },
    {
      code: "QD_OP_PL_TEMP",
      permId: permId("20240515081400003-5018"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.sophiaDavis,
      registrationDate: new Date("2024-05-15T08:14:00Z"),
      modificationDate: new Date("2024-12-01T14:05:00Z"),
      type: { code: "OPTICAL_SPECTROSCOPY" },
      tags: ["photoluminescence", "temperature-dependent", "cryogenic"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdOpticalProps },
    {
      code: "QD_OP_RAMAN",
      permId: permId("20240515081430004-5019"),
      registrator: commonUsers.janeDoe,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-05-15T08:14:30Z"),
      modificationDate: new Date("2024-12-01T14:10:00Z"),
      type: { code: "OPTICAL_SPECTROSCOPY" },
      tags: ["Raman", "structural", "phonon-modes"],
      frozenForParents: true,
    },
  ),
];

/**
 * Objects from QD_ELECTRONIC_CHAR collection
 * Testing: complex relationships, multiple measurement parameters
 */
export const qd_electronic_char_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdElectronicChar },
    {
      code: "QD_EC_IVD_001",
      permId: permId("20240625133045001-5020"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.sophiaDavis,
      registrationDate: new Date("2024-06-25T13:30:45Z"),
      modificationDate: new Date("2024-12-14T10:20:00Z"),
      type: { code: "ELECTRICAL_CHARACTERIZATION" },
      tags: ["I-V-curves", "dark-current", "illuminated", "single-device"],
    },
  ),
  mockObject(
    { collection: qdElectronicChar },
    {
      code: "QD_EC_TRANSISTOR_001",
      permId: permId("20240625133100002-5021"),
      registrator: commonUsers.sophiaDavis,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-06-25T13:31:00Z"),
      modificationDate: new Date("2024-12-14T10:25:00Z"),
      type: { code: "ELECTRICAL_CHARACTERIZATION" },
      tags: ["transistor", "FET", "transfer-curve", "output-curve"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdElectronicChar },
    {
      code: "QD_EC_CAPACITANCE",
      permId: permId("20240625133115003-5022"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.sophiaDavis,
      registrationDate: new Date("2024-06-25T13:31:15Z"),
      modificationDate: new Date("2024-12-14T10:30:00Z"),
      type: { code: "ELECTRICAL_CHARACTERIZATION" },
      tags: ["capacitance", "C-V", "HF", "LF"],
    },
  ),
  mockObject(
    { collection: qdElectronicChar },
    {
      code: "QD_EC_NOISE",
      permId: permId("20240625133130004-5023"),
      registrator: commonUsers.bobSmith,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-06-25T13:31:30Z"),
      modificationDate: new Date("2024-12-14T10:35:00Z"),
      type: { code: "ELECTRICAL_CHARACTERIZATION" },
      tags: ["noise", "1/f-noise", "flicker"],
      parents: [qdObjectRef("20240625133100002-5021", "QD_EC_TRANSISTOR_001")],
      frozenForParents: true,
    },
  ),
];

/**
 * Objects from QD_MORPHOLOGY collection
 * Testing: imaging data, very long descriptions, large file references
 */
export const qd_morphology_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdMorphology },
    {
      code: "QD_MO_TEM_001",
      permId: permId("20240703095900001-5024"),
      registrator: commonUsers.bobSmith,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-07-03T09:59:00Z"),
      modificationDate: new Date("2024-12-09T15:40:00Z"),
      type: { code: "MICROSCOPY" },
      tags: ["TEM", "HRTEM", "lattice-fringes", "size-distribution"],
      frozenForDatasets: true,
      parents: [qdObjectRef("20240703100030004-5027", "QD_MO_XRD_001")],
    },
  ),
  mockObject(
    { collection: qdMorphology },
    {
      code: "QD_MO_SEM_001",
      permId: permId("20240703095930002-5025"),
      registrator: commonUsers.bobSmith,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-07-03T09:59:30Z"),
      modificationDate: new Date("2024-12-09T15:45:00Z"),
      type: { code: "MICROSCOPY" },
      tags: ["SEM", "surface-morphology", "EDS", "elemental-analysis"],
      parents: [qdObjectRef("20240703100030004-5027", "QD_MO_XRD_001")],
    },
  ),
  mockObject(
    { collection: qdMorphology },
    {
      code: "QD_MO_AFM_001",
      permId: permId("20240703100000003-5026"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.bobSmith,
      registrationDate: new Date("2024-07-03T10:00:00Z"),
      modificationDate: new Date("2024-12-09T15:50:00Z"),
      type: { code: "MICROSCOPY" },
      tags: ["AFM", "3D-height", "roughness", "surface-characterization"],
      frozenForChildren: true,
    },
  ),
  mockObject(
    { collection: qdMorphology },
    {
      code: "QD_MO_XRD_001",
      permId: permId("20240703100030004-5027"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-07-03T10:00:30Z"),
      modificationDate: new Date("2024-12-09T15:55:00Z"),
      type: { code: "XRD" },
      tags: ["XRD", "diffraction", "crystal-structure", "strain"],
      frozenForDatasets: true,
    },
  ),
];

/**
 * Objects from QD_THERMAL_ANALYSIS collection
 * Testing: temperature-dependent data, long-term measurements
 */
export const qd_thermal_analysis_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdThermalAnalysis },
    {
      code: "QD_TA_DSC_001",
      permId: permId("20240812152700001-5028"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.mariaGarcia,
      registrationDate: new Date("2024-08-12T15:27:00Z"),
      modificationDate: new Date("2024-11-30T12:15:00Z"),
      type: { code: "THERMAL_ANALYSIS" },
      tags: ["DSC", "thermal-transition", "calorimetry"],
    },
  ),
  mockObject(
    { collection: qdThermalAnalysis },
    {
      code: "QD_TA_TGA_001",
      permId: permId("20240812152730002-5029"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.mariaGarcia,
      registrationDate: new Date("2024-08-12T15:27:30Z"),
      modificationDate: new Date("2024-11-30T12:20:00Z"),
      type: { code: "THERMAL_ANALYSIS" },
      tags: ["TGA", "mass-loss", "thermal-stability"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdThermalAnalysis },
    {
      code: "QD_TA_DTA_001",
      permId: permId("20240812152800003-5030"),
      registrator: commonUsers.mariaGarcia,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-08-12T15:28:00Z"),
      modificationDate: new Date("2024-11-30T12:25:00Z"),
      type: { code: "THERMAL_ANALYSIS" },
      tags: ["DTA", "endothermic", "exothermic"],
      parents: [qdObjectRef("20240812152700001-5028", "QD_TA_DSC_001")],
    },
  ),
];

/**
 * Objects from QD_CONTROL_SAMPLES collection
 * Testing: reference samples with minimal properties
 */
export const qd_control_samples_objects: OpenbisObject[] = [
  mockObject(
    { collection: qdControlSamples },
    {
      code: "QD_REF_CdSe",
      permId: permId("20240520110100001-5031"),
      registrator: commonUsers.davidBrown,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-05-20T11:01:00Z"),
      modificationDate: new Date("2024-12-11T08:50:00Z"),
      type: { code: "REFERENCE_SAMPLE" },
      tags: ["reference", "standard", "commercial"],
      frozenForDatasets: true,
    },
  ),
  mockObject(
    { collection: qdControlSamples },
    {
      code: "QD_REF_Blank",
      permId: permId("20240520110130002-5032"),
      registrator: commonUsers.davidBrown,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-05-20T11:01:30Z"),
      modificationDate: new Date("2024-12-11T08:55:00Z"),
      type: { code: "REFERENCE_SAMPLE" },
      tags: ["blank", "solvent", "negative-control"],
    },
  ),
];

/**
 * Objects from QD_SCREENING collection: more than a page of a list holds, one
 * registered every hour.
 */
export const qd_screening_objects: OpenbisObject[] = Array.from(
  { length: 250 },
  (_, index) => {
    const date = new Date(Date.UTC(2024, 10, 6, 8 + index));
    return mockObject(
      { collection: qdScreening },
      {
        code: `QD_SCR_${index + 1}`,
        permId: permId(
          `${date.toISOString().replace(/\D/g, "")}-${7000 + index}`,
        ),
        registrator: commonUsers.aliceWilson,
        modifier: commonUsers.aliceWilson,
        registrationDate: date,
        modificationDate: date,
        type: {
          code: index % 10 === 9 ? "REFERENCE_SAMPLE" : "QUANTUM_DOT_SAMPLE",
        },
      },
    );
  },
);

/**
 * All objects grouped by collection code for easy access in tests
 */
export const allCollectionObjects = {
  QD_BATCH_001: qd_batch_001_objects,
  QD_BATCH_002: qd_batch_002_objects,
  QD_HETEROSTRUCTURE: qd_heterostructure_objects,
  QD_OPTICAL_PROPS: qd_optical_props_objects,
  QD_ELECTRONIC_CHAR: [
    ...qd_electronic_char_objects,
    ...(magnetometryType.objects ?? []),
  ],
  QD_MORPHOLOGY: qd_morphology_objects,
  QD_THERMAL_ANALYSIS: qd_thermal_analysis_objects,
  QD_CONTROL_SAMPLES: qd_control_samples_objects,
  QD_STABILITY_TEST: [
    ...(tensileTestType.objects ?? []),
    ...(thermographyType.objects ?? []),
  ],
  QD_PHOTOLUMINESCENCE: scintillationType.objects ?? [],
  QD_ARCHIVED_DATA: elnEntry2010Type.objects ?? [],
  QD_SCREENING: qd_screening_objects,
};

/**
 * Flatten all objects for quick access
 */
export const allObjectsFlat: OpenbisObject[] =
  Object.values(allCollectionObjects).flat();
