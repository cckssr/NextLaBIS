import type { WithName } from "@/lib/entities/model";
import type {
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";

/** Data of the space page. */
export interface SpaceOverview {
  space: OpenbisSpace;
  projects: OpenbisProject[];
  /** Only the objects that belong to no project. */
  objects: WithName<OpenbisObject>[];
}
