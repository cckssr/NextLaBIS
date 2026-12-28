import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisCollectionDetail,
  OpenbisDataset,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";

/** Data of the collection page. */
export interface CollectionOverview extends PropertiesOverview {
  collection: OpenbisCollectionDetail;
  /** Whether the page offers to edit the collection. */
  canEdit: boolean;
  /** Whether the page offers to create an object in it. */
  canCreate: boolean;
  objects: WithName<OpenbisObject>[];
  /** Datasets of the collection itself and of its objects. */
  datasets: WithName<OpenbisDataset>[];
}

/** What is chosen already on the page for a new collection. */
export interface NewCollectionQuery {
  typeCode?: string;
  /** See `toPlaceId`. */
  projectId?: string;
}
