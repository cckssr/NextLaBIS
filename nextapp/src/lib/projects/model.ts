import type { ListPage } from "@/lib/entities/entityList";
import type { WithName } from "@/lib/entities/model";
import type {
  EntityCreationResult,
  EntityPlace,
} from "@/lib/entities/newEntity";
import type {
  OpenbisCollection,
  OpenbisObject,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";

/** Data of the project page. */
export interface ProjectOverview {
  project: OpenbisProject;
  /** Whether the page offers to edit the project. */
  canEdit: boolean;
  /** Whether the page offers to create a collection or an object in it. */
  canCreate: boolean;
  /**
   * Key of the local draft of unsaved changes (`toDraftKey`); missing if the
   * project cannot be edited.
   */
  draftKey?: string;
  collections: WithName<OpenbisCollection>[];
  /**
   * The first ones, see `LIST_PAGE_SIZE`. Not from all objects of the project,
   * see `isInProjectOverview`.
   */
  objects: ListPage<WithName<OpenbisObject>>;
}

/** What the form for a new project needs. */
export interface NewProject {
  /** Spaces the project can be in. */
  spaces: EntityPlace[];
  /** Chosen at the start. */
  space: EntityPlace | null;
}

/** A new project as the user entered it. */
export interface ProjectCreation {
  /** The space (`toPlaceId`). */
  placeId: string;
  /** openBIS does not generate codes for projects. */
  code: string;
  description?: string;
}

/** Creates one project. */
export type CreateProject = (
  creation: ProjectCreation,
) => Promise<EntityCreationResult>;
