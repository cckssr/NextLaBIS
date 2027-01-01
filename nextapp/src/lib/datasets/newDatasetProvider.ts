// Mock data provider for creating datasets
// This will be replaced with real openBIS API calls in Phase 2

import { toDraftKey } from "@/lib/drafts/draftKey";
import type {
  EntityCreationResult,
  EntityTypeChoice,
  NewEntity,
} from "@/lib/entities/newEntity";
import { addUploadedFile } from "@/lib/files/mockProvider";
import { commonUsers } from "@/lib/mocks/commonUsers";
import {
  createdDatasets,
  nextPermId,
  uploads,
} from "@/lib/mocks/createdEntities";
import { mockDatasetTypes } from "@/lib/mocks/datasetTypes/mockDatasetTypes";
import { mockDataset } from "@/lib/mocks/entityBuilders";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import {
  findPropertyErrors,
  toPlace,
  toTypeOption,
} from "@/lib/mocks/newEntityChecks";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import type {
  OpenbisCollection,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";
import { toPlaceId } from "@/lib/utils/entityHref";
import type {
  DatasetCreation,
  DatasetUploadStart,
  NewDatasetQuery,
  UploadedDatasetCreation,
} from "./model";

type DatasetOwner = OpenbisObject | OpenbisCollection;

/** Whether the object or collection, and the collection of the object, take datasets. */
export function acceptsDatasets(owner: DatasetOwner): boolean {
  if (owner.frozenForDatasets) return false;
  if (owner.kind === "COLLECTION") return true;
  const collection = getMockCollections().find(
    ({ permId }) => permId === owner.collection?.permId,
  );
  return !collection?.frozenForDatasets;
}

const findOwner = (placeId: string): DatasetOwner | undefined =>
  [...getMockObjects(), ...getMockCollections()].find(
    (owner) => toPlaceId(owner) === placeId && acceptsDatasets(owner),
  );

const findType = (code: string) =>
  mockDatasetTypes.find((type) => type.code === code);

/** See `getDatasetTypeChoice`. */
export function getDatasetTypeChoiceMock(
  placeId: string,
): EntityTypeChoice | null {
  const owner = findOwner(placeId);
  if (!owner) return null;
  const typesInPlace = getMockDatasets()
    .filter((dataset) =>
      owner.kind === "OBJECT"
        ? dataset.object?.permId === owner.permId
        : dataset.collection?.permId === owner.permId,
    )
    .map((dataset) => dataset.type.code);
  return {
    kind: "DATASET",
    place: toPlace(owner),
    types: mockDatasetTypes.map((type) =>
      toTypeOption(type, typesInPlace, false),
    ),
  };
}

/** See `getNewDataset`. */
export function getNewDatasetMock({
  typeCode,
  placeId,
}: NewDatasetQuery): NewEntity | null {
  const type = findType(typeCode);
  const owner = findOwner(placeId);
  if (!type || !owner) return null;
  const place = toPlace(owner);
  return {
    kind: "DATASET",
    type: { code: type.code, description: type.description },
    assignments: type.assignments,
    properties: {},
    referenceObjects: allMockReferenceObjects,
    places: [place],
    place,
    source: null,
    draftKey: toDraftKey({
      instance: "mock",
      userId: commonUsers.johnDoe.userId,
      kind: "DATASET",
      id: { draftId: type.code },
    }),
  };
}

/** What openBIS would refuse about a dataset. */
function findProblem({
  typeCode,
  placeId,
  properties,
}: DatasetCreation): Extract<EntityCreationResult, { ok: false }> | null {
  const type = findType(typeCode);
  if (!type) return { ok: false, formError: "Unknown dataset type." };
  if (!findOwner(placeId))
    return {
      ok: false,
      formError: "The object or collection is frozen or does not exist.",
    };
  const propertyErrors = findPropertyErrors(
    type.assignments,
    properties,
    getMockDatasets().filter((dataset) => dataset.type.code === typeCode),
  );
  return Object.keys(propertyErrors).length > 0
    ? { ok: false, propertyErrors }
    : null;
}

/** See `startDatasetUpload`. */
export const startDatasetUploadMock = (
  creation: DatasetCreation,
): DatasetUploadStart =>
  findProblem(creation) ?? { ok: true, uploadId: crypto.randomUUID() };

/** Checks what openBIS checks, then keeps the dataset, see `createEntity`. */
export function createDatasetMock({
  uploadId,
  ...creation
}: UploadedDatasetCreation): EntityCreationResult {
  const problem = findProblem(creation);
  if (problem) return problem;
  const files = uploads.get(uploadId);
  if (!files)
    return { ok: false, formError: "The uploaded files are gone. Try again." };
  const now = new Date();
  const permId = nextPermId(now);
  const dataset = mockDataset(findOwner(creation.placeId)!, {
    permId,
    type: {
      code: creation.typeCode,
      description: findType(creation.typeCode)?.description,
    },
    dataStoreCode: "DSS1",
    registrator: commonUsers.johnDoe,
    modifier: commonUsers.johnDoe,
    registrationDate: now,
  });
  createdDatasets.push({ ...dataset, properties: creation.properties });
  // A data store server keeps uploaded files in this folder.
  for (const [path, size] of files)
    addUploadedFile(permId, `original/${path}`, size);
  uploads.delete(uploadId);
  return { ok: true, permId, code: permId };
}
