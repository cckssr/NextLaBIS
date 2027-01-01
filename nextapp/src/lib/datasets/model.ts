import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisDataset,
  OpenbisDatasetDetail,
} from "@/lib/model/OpenBISModel";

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
