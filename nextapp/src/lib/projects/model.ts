import type { WithName } from "@/lib/entities/model";
import type {
  OpenbisCollection,
  OpenbisObject,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";

/** Data of the project page. */
export interface ProjectOverview {
  project: OpenbisProject;
  collections: WithName<OpenbisCollection>[];
  /** Not all objects of the project, see `isInProjectOverview`. */
  objects: WithName<OpenbisObject>[];
}
