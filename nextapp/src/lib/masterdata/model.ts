/** What the pages about types show; see docs/modules/settings.md. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  PropertyDataType,
  PropertyTypeDefinition,
} from "@/lib/properties/model";

/** Kinds of entities that have types. */
export type TypeKind = Exclude<OpenbisEntityKind, "SPACE" | "PROJECT">;

/** An object, collection, or dataset type in the list of its kind. */
export interface EntityTypeSummary {
  code: string;
  description?: string;
  /** How many properties it has. */
  fieldCount: number;
  /** Belongs to openBIS or its ELN. openBIS 20.10 does not tell. */
  isInternal: boolean;
}

/** An object, collection, or dataset type with its properties. */
export interface EntityTypeDetails {
  kind: TypeKind;
  code: string;
  description?: string;
  isInternal: boolean;
  /** Start of generated codes; only objects have one. */
  generatedCodePrefix?: string;
  /** In display order. */
  assignments: PropertyAssignment[];
  /** Entities of this type that the user can see. */
  entityCount: number;
}

/** A property type in the list of all. */
export interface PropertyTypeSummary {
  code: string;
  label: string;
  description?: string;
  dataType: PropertyDataType;
  multiValue: boolean;
  isInternal: boolean;
  /** Number of types of all kinds that have it. */
  usageCount: number;
}

/** A type that has a property. */
export interface PropertyUsage {
  kind: TypeKind;
  typeCode: string;
  mandatory: boolean;
}

export interface PropertyTypeDetails {
  propertyType: PropertyTypeDefinition;
  usedIn: PropertyUsage[];
}
