/**
 * Mock datasets attached to objects of the Space → Project → Collection →
 * Object hierarchy. Minimal: enough for the dataset page and its breadcrumbs.
 * Datasets reference their object and collection by code, like the object
 * mocks reference their collection.
 */
import type { OpenbisDataset, OpenbisPermId } from "../model/OpenBISModel";
import { commonUsers } from "./commonUsers";
import {
  qd_batch_001_objects,
  qd_batch_002_objects,
} from "./mockCollectionObjects";

const [qdB1First] = qd_batch_001_objects;
const [qdB2First] = qd_batch_002_objects;

function dataset(
  fields: Pick<
    OpenbisDataset,
    | "code"
    | "permId"
    | "datasetType"
    | "objectIdentifier"
    | "collectionIdentifier"
    | "registrationDate"
  > &
    Partial<OpenbisDataset>,
): OpenbisDataset {
  return {
    kind: "DATASET",
    logicalKind: "Physical",
    registratedBy: commonUsers.johnDoe,
    modifiedBy: commonUsers.johnDoe,
    modificationDate: fields.registrationDate,
    accessDate: fields.registrationDate,
    dataProducedBy: "",
    dataProductionDate: fields.registrationDate,
    datastoreCode: "DSS1",
    measured: true,
    postRegistrationProcessingDone: true,
    ...fields,
  };
}

export const datasetsMock: OpenbisDataset[] = [
  dataset({
    code: "20240116101500001-6001",
    permId: "20240116101500001-6001" as OpenbisPermId,
    datasetType: "RAW_DATA",
    description: "Absorption spectrum of the first synthesis run",
    objectIdentifier: qdB1First.code,
    collectionIdentifier: qdB1First.collectionIdentifier,
    registrationDate: new Date("2024-01-16T10:15:00Z"),
  }),
  dataset({
    code: "20240117143000002-6002",
    permId: "20240117143000002-6002" as OpenbisPermId,
    datasetType: "ANALYZED_DATA",
    description: "Fitted peak positions derived from the absorption spectrum",
    objectIdentifier: qdB1First.code,
    collectionIdentifier: qdB1First.collectionIdentifier,
    registrationDate: new Date("2024-01-17T14:30:00Z"),
    measured: false,
    parentsIdentifiers: ["20240116101500001-6001"],
  }),
  dataset({
    code: "20240203090000003-6003",
    permId: "20240203090000003-6003" as OpenbisPermId,
    datasetType: "RAW_DATA",
    objectIdentifier: qdB2First.code,
    collectionIdentifier: qdB2First.collectionIdentifier,
    registrationDate: new Date("2024-02-03T09:00:00Z"),
  }),
];
