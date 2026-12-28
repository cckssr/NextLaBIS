import type { ListPage } from "@/lib/entities/entityList";
import type { WithName } from "@/lib/entities/model";
import type {
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";

/** Data of the space page. */
export interface SpaceOverview {
  space: OpenbisSpace;
  /** Whether the page offers to edit the space. */
  canEdit: boolean;
  /** Whether the page offers to create a project in it. */
  canCreate: boolean;
  /**
   * Key of the local draft of unsaved changes (`toDraftKey`); missing if the
   * space cannot be edited.
   */
  draftKey?: string;
  projects: OpenbisProject[];
  /** The first objects that belong to no project and no collection. */
  objects: ListPage<WithName<OpenbisObject>>;
}
