import { expect, it } from "vitest";

import { saveUploadPartMock } from "@/lib/files/mockProvider";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { toPlaceId } from "@/lib/utils/entityHref";
import { getEntityFilesMock } from "@/lib/files/mockProvider";
import { datasetFolder } from "./datasetPaths";
import { getDatasetOverviewMock } from "./mockProvider";
import {
  acceptsDatasets,
  createDatasetMock,
  getDatasetTypeChoiceMock,
  getNewDatasetMock,
  startDatasetUploadMock,
} from "./newDatasetProvider";

const open = allMockObjects.find(acceptsDatasets)!;
const creation = {
  typeCode: "RAW_DATA",
  placeId: toPlaceId(open),
  properties: { NAME: "Spectrum" },
};

it("creates a dataset of the files that have arrived", () => {
  const start = startDatasetUploadMock(creation);
  if (!start.ok) throw new Error(JSON.stringify(start));
  const { uploadId } = start;
  const part = { path: "DEFAULT/a.csv", offset: 0, size: 3 };
  saveUploadPartMock(uploadId, part, new Uint8Array(3));

  const result = createDatasetMock({ ...creation, uploadId });
  if (!result.ok) throw new Error(JSON.stringify(result));
  const { dataset } = getDatasetOverviewMock(result.permId)!;
  expect(dataset).toMatchObject({
    object: { permId: open.permId },
    properties: { NAME: "Spectrum" },
  });
  expect(getEntityFilesMock(dataset).files).toMatchObject([
    { path: "/original/DEFAULT/a.csv", size: 3 },
  ]);
  // The files went into the first one.
  expect(createDatasetMock({ ...creation, uploadId }).ok).toBe(false);
});

it("has no form without a place that takes datasets", () => {
  expect(getNewDatasetMock(creation)?.place?.permId).toBe(open.permId);
  const placeId = "/object/1-1";
  expect(getNewDatasetMock({ ...creation, placeId })).toBeNull();
  expect(getDatasetTypeChoiceMock(placeId)).toBeNull();
  expect(startDatasetUploadMock({ ...creation, placeId }).ok).toBe(false);
});

it("puts a folder around several files, unless they have one", () => {
  expect(datasetFolder(["a.txt"])).toBe("");
  expect(datasetFolder(["run/a.txt", "run/sub/b.txt"])).toBe("");
  expect(datasetFolder(["a.txt", "b.txt"])).toBe("DEFAULT/");
  expect(datasetFolder(["run/a.txt", "b.txt"])).toBe("DEFAULT/");
  expect(datasetFolder(["run/a.txt", "run2/b.txt"])).toBe("DEFAULT/");
});
