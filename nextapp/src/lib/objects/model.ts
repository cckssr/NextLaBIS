import type { OpenbisObjectDetail } from "@/lib/model/OpenBISModel";
import type { PropertyAssignment } from "@/lib/properties/model";
import type { ObjectReferenceOption } from "@/lib/properties/objectCodecs";

/** Everything the page of one object shows. */
export interface ObjectOverview {
  object: OpenbisObjectDetail;
  /** Property assignments of the object's type. */
  assignments: PropertyAssignment[];
  /** Objects its OBJECT properties can resolve and offer. */
  referenceObjects: ObjectReferenceOption[];
  /** Key of the user's local draft of this object (`toDraftKey`). */
  draftKey: string;
}
