import type { PropertyAssignment } from "@/lib/properties/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";

/** What a page needs to show and edit the properties of its entity. */
export interface PropertiesOverview {
  /** Property assignments of the entity's type. */
  assignments: PropertyAssignment[];
  /** Objects its OBJECT properties can resolve and offer. */
  referenceObjects: ObjectReferenceOption[];
  /**
   * Key of the user's local draft of this entity (`toDraftKey`); missing if
   * the entity cannot be edited.
   */
  draftKey?: string;
}

/** An entity in a list, with the name from its properties (`getEntityName`). */
export type WithName<T> = T & { name: string | null };
