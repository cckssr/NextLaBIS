import type { ListPage } from "@/lib/entities/entityList";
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
  /** Whether the page offers to create a dataset in it. */
  canCreateDataset: boolean;
  /** Whether the page offers to add files to it, if the server has such files. */
  canUploadFiles: boolean;
  /** The first ones, see `LIST_PAGE_SIZE`. */
  objects: ListPage<WithName<OpenbisObject>>;
  /** The first datasets of the collection itself and of its objects. */
  datasets: ListPage<WithName<OpenbisDataset>>;
}

/** What is chosen already on the page for a new collection. */
export interface NewCollectionQuery {
  typeCode?: string;
  /** See `toPlaceId`. */
  projectId?: string;
}
