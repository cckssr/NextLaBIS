import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
  OpenbisObjectDetail,
} from "@/lib/model/OpenBISModel";

/** Everything the page of one object shows. */
export interface ObjectOverview extends PropertiesOverview {
  object: OpenbisObjectDetail;
  /** Whether the page offers to edit the object and to create one like it. */
  canEdit: boolean;
  /** The related objects as lists show them; `object` has only references. */
  parents: WithName<OpenbisObject>[];
  children: WithName<OpenbisObject>[];
  container: WithName<OpenbisObject> | null;
  components: WithName<OpenbisObject>[];
  datasets: WithName<OpenbisDataset>[];
  /**
   * Files stored directly on the object, without folders; `null` if the
   * server has no such files (`ServerCapabilities.afs`) or they are not
   * connected.
   */
  files: OpenbisFile[] | null;
}
