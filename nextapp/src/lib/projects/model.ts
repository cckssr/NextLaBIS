import type { WithName } from "@/lib/entities/model";
import type {
  OpenbisCollection,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";

/** Data of the project page: the project and its collections. */
export interface ProjectOverview {
  project: OpenbisProject;
  collections: WithName<OpenbisCollection>[];
}
