import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisCollectionDetail,
  OpenbisDataset,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";

/** Data of the collection page. */
export interface CollectionOverview extends PropertiesOverview {
  collection: OpenbisCollectionDetail;
  objects: WithName<OpenbisObject>[];
  /** Datasets of the collection itself and of its objects. */
  datasets: WithName<OpenbisDataset>[];
}
