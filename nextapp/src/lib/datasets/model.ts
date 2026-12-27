import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisDataset,
  OpenbisDatasetDetail,
  OpenbisFile,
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
  /**
   * Files of the dataset, without folders; `null` for the kinds `CONTAINER`
   * and `LINK`, which have none in openBIS, or if they are not connected.
   */
  files: OpenbisFile[] | null;
}
