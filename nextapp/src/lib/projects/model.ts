import {
  OpenbisCollection,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";

type ProjectTable = OpenbisProject & {
  // Extend with additional properties if needed
  numberOfCollections: number;
  numberOfObjects: number;
};

/** The projects of one space, as listed in mockProject.ts. */
export type SpaceProjects = {
  space: OpenbisSpace;
  projects: Array<ProjectTable>;
};

/** Data of the project page: the project and its collections. */
export type ProjectOverview = {
  project: OpenbisProject;
  collections: OpenbisCollection[];
};
