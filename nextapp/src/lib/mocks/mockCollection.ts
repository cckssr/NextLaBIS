/**
 * Comprehensive mock data for OpenBIS Collections within Projects.
 * Each collection contains multiple objects with properties.
 * Follows hierarchy: Space → Project → Collection → Object
 *
 * NOTE: numberOfObjects values are defined here but in Phase 2 will be
 * calculated from actual object data, matching API behavior.
 */
import { ProjectCollections } from "@/lib/collections/model";
import { mockCollection, permId } from "./entityBuilders";
import { commonUsers } from "./commonUsers";
import { projectOverviewMock } from "./mockProject";

// Extract QD_CHAR_2024 project from mockProject
const qdCharProject = projectOverviewMock.projects.find(
  (p) => p.code === "QD_CHAR_2024",
);
if (!qdCharProject) {
  throw new Error(
    "Invalid mock data: QD_CHAR_2024 project not found in mockProject. Ensure mockProject is initialized first.",
  );
}

// Collection Overview for project QD_CHAR_2024 in SPACE_ONE
export const collectionOverviewMock: ProjectCollections = {
  project: qdCharProject,
  collections: [
    mockCollection(qdCharProject, {
      code: "QD_BATCH_001",
      permId: permId("20240115093000123-4501"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.bobSmith,
      registrationDate: new Date("2024-01-15T09:30:00Z"),
      modificationDate: new Date("2024-12-10T14:20:00Z"),
      type: { code: "SYNTHETIC_SAMPLE_BATCH" },
      tags: ["CdSe", "core-shell", "2024-Q1"],
      numberOfObjects: 24,
    }),
    mockCollection(qdCharProject, {
      code: "QD_BATCH_002",
      permId: permId("20240202145500456-4502"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-02-02T14:55:00Z"),
      modificationDate: new Date("2024-12-08T11:45:00Z"),
      type: { code: "SYNTHETIC_SAMPLE_BATCH" },
      tags: ["PbS", "temperature-study", "2024-Q1"],
      numberOfObjects: 32,
    }),
    mockCollection(qdCharProject, {
      code: "QD_HETEROSTRUCTURE",
      permId: permId("20240310102230789-4503"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-03-10T10:22:00Z"),
      modificationDate: new Date("2024-12-12T16:10:00Z"),
      type: { code: "SYNTHETIC_SAMPLE_BATCH" },
      tags: ["heterostructure", "composition-study", "high-priority"],
      numberOfObjects: 18,
    }),
    mockCollection(qdCharProject, {
      code: "QD_STABILITY_TEST",
      permId: permId("20240420164530234-4504"),
      registrator: commonUsers.mariaGarcia,
      modifier: commonUsers.davidBrown,
      registrationDate: new Date("2024-04-20T16:45:00Z"),
      modificationDate: new Date("2024-11-25T09:30:00Z"),
      type: { code: "STABILITY_TEST" },
      tags: ["stability", "degradation", "long-term-study"],
      numberOfObjects: 28,
    }),
    mockCollection(qdCharProject, {
      code: "QD_OPTICAL_PROPS",
      permId: permId("20240515081245567-4505"),
      registrator: commonUsers.sophiaDavis,
      modifier: commonUsers.charlesLi,
      registrationDate: new Date("2024-05-15T08:12:00Z"),
      modificationDate: new Date("2024-12-01T13:55:00Z"),
      type: { code: "CHARACTERIZATION_DATA" },
      tags: ["spectroscopy", "optical", "fluorescence"],
      numberOfObjects: 45,
    }),
    mockCollection(qdCharProject, {
      code: "QD_ELECTRONIC_CHAR",
      permId: permId("20240625133021890-4506"),
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.sophiaDavis,
      registrationDate: new Date("2024-06-25T13:30:00Z"),
      modificationDate: new Date("2024-12-14T10:20:00Z"),
      type: { code: "CHARACTERIZATION_DATA" },
      tags: ["electronics", "I-V-curves", "transistor"],
      numberOfObjects: 36,
    }),
    mockCollection(qdCharProject, {
      code: "QD_MORPHOLOGY",
      permId: permId("20240703095815123-4507"),
      registrator: commonUsers.bobSmith,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-07-03T09:58:00Z"),
      modificationDate: new Date("2024-12-09T15:40:00Z"),
      type: { code: "MICROSCOPY_DATA" },
      tags: ["TEM", "SEM", "morphology", "imaging"],
      numberOfObjects: 52,
    }),
    mockCollection(qdCharProject, {
      code: "QD_THERMAL_ANALYSIS",
      permId: permId("20240812152643456-4508"),
      registrator: commonUsers.aliceWilson,
      modifier: commonUsers.mariaGarcia,
      registrationDate: new Date("2024-08-12T15:26:00Z"),
      modificationDate: new Date("2024-11-30T12:15:00Z"),
      type: { code: "CHARACTERIZATION_DATA" },
      tags: ["DSC", "TGA", "thermal", "analysis"],
      numberOfObjects: 22,
    }),
    mockCollection(qdCharProject, {
      code: "QD_CONTROL_SAMPLES",
      permId: permId("20240520110034789-4509"),
      registrator: commonUsers.davidBrown,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date("2024-05-20T11:00:00Z"),
      modificationDate: new Date("2024-12-11T08:50:00Z"),
      type: { code: "QUALITY_CONTROL" },
      tags: ["QC", "reference", "standard"],
      numberOfObjects: 12,
    }),
    mockCollection(qdCharProject, {
      code: "QD_PHOTOLUMINESCENCE",
      permId: permId("20240918165530234-4510"),
      registrator: commonUsers.sophiaDavis,
      modifier: commonUsers.aliceWilson,
      registrationDate: new Date("2024-09-18T16:55:00Z"),
      modificationDate: new Date("2024-12-13T14:30:00Z"),
      type: { code: "CHARACTERIZATION_DATA" },
      tags: ["photoluminescence", "quantum-yield", "lifetime"],
      numberOfObjects: 41,
    }),
    mockCollection(qdCharProject, {
      code: "QD_BATCH_COMPARISON",
      permId: permId("20241001093215567-4511"),
      registrator: commonUsers.charlesLi,
      modifier: commonUsers.janeDoe,
      registrationDate: new Date("2024-10-01T09:32:00Z"),
      modificationDate: new Date("2024-12-15T16:45:00Z"),
      type: { code: "ANALYSIS_RESULTS" },
      tags: ["comparison", "statistics", "analysis"],
      numberOfObjects: 15,
    }),
    mockCollection(qdCharProject, {
      code: "QD_ARCHIVED_DATA",
      permId: permId("20240605142820890-4512"),
      registrator: commonUsers.mariaGarcia,
      modifier: commonUsers.sophiaDavis,
      registrationDate: new Date("2024-06-05T14:28:00Z"),
      modificationDate: new Date("2024-12-01T10:15:00Z"),
      type: { code: "ARCHIVED_DATA" },
      tags: ["archived", "historical", "2023-data"],
      numberOfObjects: 67,
    }),
  ],
};

/** The mock collection with this code; throws, because mocks rely on it. */
export function findMockCollection(code: string) {
  const collection = collectionOverviewMock.collections.find(
    (c) => c.code === code,
  );
  if (!collection)
    throw new Error(`Invalid mock data: no collection ${code} in mocks`);
  return collection;
}
