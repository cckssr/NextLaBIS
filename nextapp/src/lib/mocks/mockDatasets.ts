/**
 * Mock datasets attached to objects of the Space → Project → Collection →
 * Object hierarchy. Minimal: enough for the dataset page and its breadcrumbs.
 * Further cases (other owners and kinds): `entityShapes/`.
 */
import type { OpenbisDataset, OpenbisFile } from "@/lib/model/OpenBISModel";
import { commonUsers } from "./commonUsers";
import { mockDataset, permId, refTo } from "./entityBuilders";
import {
  qd_batch_001_objects,
  qd_batch_002_objects,
} from "./mockCollectionObjects";

const [qdB1First] = qd_batch_001_objects;
const [qdB2First] = qd_batch_002_objects;

const common = {
  registrator: commonUsers.johnDoe,
  modifier: commonUsers.johnDoe,
  dataStoreCode: "DSS1",
};

/** Absorption spectrum of the first synthesis run. */
const absorptionSpectrum = mockDataset(qdB1First, {
  ...common,
  permId: permId("20240116101500001-6001"),
  type: { code: "RAW_DATA" },
  registrationDate: new Date("2024-01-16T10:15:00Z"),
  dataProductionDate: new Date("2024-01-16T09:40:00Z"),
});

/** Peak positions fitted to the spectrum. */
const peakPositions = mockDataset(qdB1First, {
  ...common,
  permId: permId("20240117143000002-6002"),
  type: { code: "ANALYZED_DATA" },
  registrationDate: new Date("2024-01-17T14:30:00Z"),
  measured: false,
  parents: [refTo(absorptionSpectrum)],
});

export const datasetsMock: OpenbisDataset[] = [
  absorptionSpectrum,
  peakPositions,
  mockDataset(qdB2First, {
    ...common,
    permId: permId("20240203090000003-6003"),
    type: { code: "RAW_DATA" },
    registrationDate: new Date("2024-02-03T09:00:00Z"),
  }),
];

/** A data store server keeps uploaded files in the folder `original`. */
const file = (
  { permId: ownerPermId, registrationDate }: OpenbisDataset,
  path: string,
  size?: number,
): OpenbisFile => ({
  ownerPermId,
  path,
  name: path.slice(path.lastIndexOf("/") + 1),
  directory: size === undefined,
  size,
  lastModified: registrationDate,
});

/** Files of the first two datasets; the others show the empty state. */
export const datasetFiles: OpenbisFile[] = [
  file(absorptionSpectrum, "/original"),
  file(absorptionSpectrum, "/original/absorption_batch1.csv", 182_400),
  file(absorptionSpectrum, "/original/baseline.csv", 181_950),
  file(absorptionSpectrum, "/original/instrument.log", 2_310),
  file(peakPositions, "/original"),
  file(peakPositions, "/original/peaks.json", 640),
];
