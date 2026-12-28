import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type {
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
  OpenbisObjectDetail,
} from "@/lib/model/OpenBISModel";

/** The two ends of a link between objects, as seen from one of them. */
export type ObjectRelation = "parents" | "children";

/** An object that is, or can be, a parent or a child of another one. */
export interface RelatedObject extends ObjectReferenceOption {
  /** Frozen for the relation: openBIS neither adds nor removes the link. */
  locked: boolean;
}

/** What the browser asks for when the user looks for an object. */
export interface ObjectSearchQuery {
  /** Words that all have to occur; without any, the objects changed last. */
  text: string;
  /** What the object shall become; those frozen for it are left out. */
  relation?: ObjectRelation;
  /** Only objects of this type. */
  objectTypeCode?: string;
}

/** Finds objects to link or to refer to, best matches first. */
export type SearchObjects = (
  query: ObjectSearchQuery,
) => Promise<RelatedObject[]>;

/** Everything the page of one object shows. */
export interface ObjectOverview extends PropertiesOverview {
  object: OpenbisObjectDetail;
  /** Whether the page offers to edit the object. */
  canEdit: boolean;
  /** Whether the page offers to create one like it. */
  canCreate: boolean;
  /** The related objects as lists show them; `object` has only references. */
  parents: WithName<OpenbisObject>[];
  children: WithName<OpenbisObject>[];
  container: WithName<OpenbisObject> | null;
  components: WithName<OpenbisObject>[];
  datasets: WithName<OpenbisDataset>[];
  /**
   * Files stored directly on the object, without folders; `null` if the
   * server has no such files (`ServerCapabilities.afs`) or they are not
   * connected.
   */
  files: OpenbisFile[] | null;
}

/** What is chosen already on the page for a new object. */
export interface NewObjectQuery {
  typeCode?: string;
  /** See `toPlaceId`. */
  placeId?: string;
  /** permId of the object to duplicate; it decides the type. */
  sourceId?: string;
  /** permId of the object to link as parent; not together with `sourceId`. */
  parentId?: string;
}
