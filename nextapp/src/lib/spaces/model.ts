import type { InventoryUse } from "@/lib/eln/inventory";
import type { ListPage } from "@/lib/entities/entityList";
import type { WithName } from "@/lib/entities/model";
import type { EntityCreationResult } from "@/lib/entities/newEntity";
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

/** A new space as the user entered it. */
export interface SpaceCreation {
  /** openBIS does not generate codes for spaces. */
  code: string;
  description?: string;
  /** Puts it into the inventory of the ELN; without it, it is for the lab notebook. */
  inventory?: InventoryUse;
}

/** Creates one space. */
export type CreateSpace = (
  creation: SpaceCreation,
) => Promise<EntityCreationResult>;
