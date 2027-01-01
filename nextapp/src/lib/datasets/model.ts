import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisDataset,
  OpenbisDatasetDetail,
} from "@/lib/model/OpenBISModel";
import type { RawPropertyValues } from "@/lib/properties/model";

/** Everything the page of one dataset shows. */
export interface DatasetOverview extends PropertiesOverview {
  dataset: OpenbisDatasetDetail;
  /** Whether the page offers to edit the dataset. */
  canEdit: boolean;
  /** The related datasets as lists show them; `dataset` has only references. */
  parents: WithName<OpenbisDataset>[];
  children: WithName<OpenbisDataset>[];
  containers: WithName<OpenbisDataset>[];
  components: WithName<OpenbisDataset>[];
}

/** What is chosen already on the page for a new dataset. */
export interface NewDatasetQuery {
  typeCode: string;
  /** The object or collection (`toPlaceId`). */
  placeId: string;
}

/** A new dataset as the user entered it, without its files. */
export interface DatasetCreation {
  typeCode: string;
  /** The object or collection (`toPlaceId`). */
  placeId: string;
  properties: RawPropertyValues;
}

/** A new dataset whose files have arrived. */
export interface UploadedDatasetCreation extends DatasetCreation {
  uploadId: string;
}

/** Where to upload the files of a dataset, or why openBIS would refuse it. */
export type DatasetUploadStart =
  { ok: true; uploadId: string } | Extract<EntitySaveResult, { ok: false }>;
