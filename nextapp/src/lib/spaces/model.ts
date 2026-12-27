import type { WithName } from "@/lib/entities/model";
import type {
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";

/** Data of the space page. */
export interface SpaceOverview {
  space: OpenbisSpace;
  /** Key of the local draft of unsaved changes, see `toDraftKey`. */
  draftKey: string;
  projects: OpenbisProject[];
  /** Only the objects that belong to no project. */
  objects: WithName<OpenbisObject>[];
}
