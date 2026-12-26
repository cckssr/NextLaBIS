import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";

/**
 * An object type of the mocks with its property assignments and the
 * property values of its objects. Values are raw, in the form openBIS 7.1
 * returns them (see `propertyValueCases.ts`).
 */
export interface MockObjectType {
  /** Object type code, e.g. `XRD`; property codes carry it as namespace, e.g. `XRD.WAVELENGTH`. */
  code: string;
  description: string;
  /** Start of generated codes; without one, the first letters of the code. */
  generatedCodePrefix?: string;
  /** Field of physics the type stands for, for docs and stories. */
  field: string;
  /** Property assignments, by ordinal. */
  assignments: PropertyAssignment[];
  /**
   * Property values by object code. At least one object is fully filled and
   * one partly filled.
   */
  values: Record<string, RawPropertyValues>;
  /** Stored values that do not parse or resolve, for error stories. */
  invalidValues?: RawPropertyValues;
  /** Objects of this type that are not in `mockCollectionObjects.ts` yet. */
  objects?: OpenbisObject[];
  /** Objects that OBJECT properties of this type can reference. */
  referenceObjects?: ObjectReferenceOption[];
}
