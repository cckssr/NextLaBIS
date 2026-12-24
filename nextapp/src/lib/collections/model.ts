import {
  OpenbisCollection,
  OpenbisObject,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";

type CollectionTable = OpenbisCollection & {
  // Extend with additional properties if needed
  numberOfObjects: number;
};

/** The collections of one project, as listed in mockCollection.ts. */
export type ProjectCollections = {
  project: OpenbisProject;
  collections: Array<CollectionTable>;
};

/** Data of the collection page: the collection, its project and objects. */
export type CollectionOverview = {
  project: OpenbisProject;
  collection: CollectionTable;
  objects: OpenbisObject[];
};
