import type { ObjectReferenceOption } from "../codecs/objectCodecs";
import type { RawPropertyValue } from "../model";

/**
 * A value for a property that the user chose elsewhere, e.g. in the history.
 * The form starts with it as an unsaved change.
 */
export interface PropertyProposal {
  code: string;
  value: RawPropertyValue;
  /** Objects it refers to. */
  objects: readonly ObjectReferenceOption[];
}
