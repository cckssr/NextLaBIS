import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

/** Headings of the sections an entity page can have. */
export const ENTITY_SECTION_TITLES = {
  description: "Description",
  properties: "Properties",
  parents: "Parents",
  children: "Children",
  container: "Container",
  containers: "Containers",
  components: "Components",
  projects: "Projects",
  collections: "Collections",
  objects: "Objects",
  datasets: "Datasets",
  files: "Files",
  comments: "Comments",
  access: "Access",
} as const;

/** Also the anchor of the section, e.g. `/object/<permId>#parents`. */
export type EntitySectionId = keyof typeof ENTITY_SECTION_TITLES;

/**
 * Sections of each entity kind in display order. The single place that
 * decides which sections a page can have and how they follow each other;
 * `EntityPageLayout` renders them in this order. An object has at most one
 * container, a dataset can be in several.
 */
export const ENTITY_SECTIONS = {
  SPACE: ["description", "projects", "objects", "access"],
  PROJECT: ["description", "collections", "objects"],
  COLLECTION: ["properties", "objects", "datasets", "files", "comments"],
  OBJECT: [
    "properties",
    "parents",
    "children",
    "container",
    "components",
    "datasets",
    "files",
    "comments",
  ],
  DATASET: [
    "properties",
    "parents",
    "children",
    "containers",
    "components",
    "files",
    "comments",
  ],
} as const satisfies Record<OpenbisEntityKind, readonly EntitySectionId[]>;

/** The sections a page of this kind can have. */
export type EntitySectionIdOf<K extends OpenbisEntityKind> =
  (typeof ENTITY_SECTIONS)[K][number];
