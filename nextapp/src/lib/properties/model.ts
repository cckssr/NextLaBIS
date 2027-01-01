/**
 * Domain model of the openBIS property system, independent of React.
 *
 * Decisions are logged in the Storybook page "Properties/Introduction"
 * (src/components/properties/PropertySystem.mdx).
 */

/**
 * openBIS property data types, as in the V3 JSON-RPC API
 * (`as.dto.property.DataType`), with one deliberate exception:
 *
 * - `OBJECT` is a reference to an object. The API still uses the legacy
 *   name for it; the Phase 2 API adapter maps it. This project uses the
 *   current openBIS terms everywhere (see docs/glossary.md).
 * - `JSON` and the `ARRAY_*` types exist from openBIS 7 on.
 * - There is no `ENUM` data type; enumerations are `CONTROLLEDVOCABULARY`.
 */
export type PropertyDataType =
  | "INTEGER"
  | "REAL"
  | "BOOLEAN"
  | "VARCHAR"
  | "MULTILINE_VARCHAR"
  | "HYPERLINK"
  | "DATE"
  | "TIMESTAMP"
  | "CONTROLLEDVOCABULARY"
  | "OBJECT"
  | "MATERIAL"
  | "XML"
  | "JSON"
  | "ARRAY_INTEGER"
  | "ARRAY_REAL"
  | "ARRAY_STRING"
  | "ARRAY_TIMESTAMP";

/** A term of a controlled vocabulary. */
export interface VocabularyTerm {
  code: string;
  label: string;
  description?: string;
  /** Unofficial terms were added by users and await approval. */
  official?: boolean;
}

/**
 * A property type: what a property is, independent of the entity types it
 * is assigned to. Mirrors the fields of the openBIS `PropertyType` DTO that
 * the UI needs.
 */
export interface PropertyTypeDefinition {
  /** Unique code, e.g. `EMISSION_WAVELENGTH_NM`. */
  code: string;
  /** Display name. Users often put the unit here, e.g. "Wavelength (nm)". */
  label: string;
  /** Long help text; shown in a tooltip next to the label. */
  description?: string;
  dataType: PropertyDataType;
  /**
   * openBIS 7: the property holds a list of values of `dataType`
   * (not the same as the `ARRAY_*` data types). Rendered by a separate
   * multi-value variant of a field, not by the single-value field.
   */
  multiValue?: boolean;
  /** Code of the vocabulary, for `CONTROLLEDVOCABULARY`. */
  vocabularyCode?: string;
  /** Terms, for `CONTROLLEDVOCABULARY`. */
  vocabularyTerms?: VocabularyTerm[];
  /** Restricts `OBJECT` properties to objects of this object type. */
  objectTypeCode?: string;
  /**
   * Free-form metadata of the property type (`metaData` in the API). openBIS
   * uses `custom_widget` here (`Spreadsheet`, `Word Processor`), and we will
   * use it for unit metadata later.
   */
  metaData?: Record<string, string>;
  /** XML schema, for `XML`. */
  schema?: string;
  /**
   * The property type belongs to the openBIS internal namespace: only the
   * system user may change its definition. Says nothing about the value,
   * which users edit like any other (see `PropertyAssignment.plugin` for
   * values computed by the server).
   */
  managedInternally?: boolean;
}

/**
 * Server-side script on a property assignment (`PluginType` in the API;
 * `ENTITY_VALIDATION` is left out, it belongs to entity types).
 *
 * - `DYNAMIC_PROPERTY`: openBIS computes the value; users cannot edit it.
 * - `MANAGED_PROPERTY`: edited only through a form the script defines;
 *   deprecated in openBIS.
 */
export interface PropertyPlugin {
  name: string;
  type: "DYNAMIC_PROPERTY" | "MANAGED_PROPERTY";
}

/**
 * How `PropertyAssignment.pattern` is read, as documented for openBIS 7. The
 * API types it as a plain string.
 */
export type PropertyPatternType = "NONE" | "PATTERN" | "RANGES" | "VALUES";

/**
 * A property type assigned to an entity type (object, collection or dataset
 * type), with the settings that belong to that assignment.
 */
export interface PropertyAssignment {
  propertyType: PropertyTypeDefinition;
  mandatory: boolean;
  /** Section heading the property is grouped under in forms. */
  section?: string;
  /** Display order, ascending. */
  ordinal: number;
  /** When false, the property is hidden in edit forms. */
  showInEditView: boolean;
  /** Show the raw value instead of a rendered one (e.g. XML source). */
  showRawValueInForms?: boolean;
  /**
   * openBIS-side validation of the value (`pattern` + `patternType` on the
   * assignment). Enforced by the server.
   */
  pattern?: string;
  patternType?: PropertyPatternType;
  /** The value must be unique among entities of this type. */
  unique?: boolean;
  /** Script that computes or manages the value, if any. */
  plugin?: PropertyPlugin;
  /**
   * The assignment belongs to openBIS or its ELN: nobody can remove it or
   * change its settings, only its place among the properties of its section.
   */
  managedInternally?: boolean;
  /**
   * openBIS 7 only. Servers have returned nothing but `null` so far, so
   * nothing reads it yet.
   */
  computedField?: string | null;
}

/** A single raw value as the JSON-RPC API transports it. */
export type RawPropertyScalar = string | number | boolean;

/**
 * A property value as the V3 JSON-RPC API returns it in `properties`
 * (typed `Serializable` in the API, not always a string):
 *
 * - single values: a string, or a number/boolean (the typed getters, e.g.
 *   `getIntegerProperty`, are typed `number`; timestamps as epoch ms);
 * - `ARRAY_*` and multi-value properties: a list;
 * - multi-value `ARRAY_*` properties: a list of lists;
 * - `null` or absent when unset.
 *
 * Which form a given server sends is confirmed in Phase 2, so every codec
 * accepts both the string and the native form.
 */
export type RawPropertyValue =
  RawPropertyScalar | RawPropertyScalar[] | RawPropertyScalar[][] | null;

/** Property values of one entity, keyed by property code. */
export type RawPropertyValues = Record<string, RawPropertyValue | undefined>;

/** Result of parsing a raw value into the value a field edits. */
export type PropertyParseResult<TValue> =
  { ok: true; value: TValue | null } | { ok: false; error: string };

/**
 * Converts between the raw openBIS value and the typed value of one data
 * type. Every field ships one; the data layer and the forms use it, the
 * field component itself only sees typed values.
 */
export interface PropertyCodec<TValue> {
  parse(raw: RawPropertyValue): PropertyParseResult<TValue>;
  serialize(value: TValue | null): RawPropertyValue;
  /** Whether two values are equal; by default they are if they are identical. */
  isSame?(a: TValue, b: TValue): boolean;
  /** Text of a raw value that does not parse, to correct it. @default String */
  toText?(raw: RawPropertyValue): string;
}

/**
 * Field-level validation: format and range of one value. Returns an error
 * message, or `null` when valid. Mandatory checks and cross-field rules are
 * form-level and do not belong here.
 */
export type PropertyValidator<TValue> = (value: TValue | null) => string | null;

/**
 * How a value takes space in the form: on one line where possible, as a block
 * of text, as a block of code, or as a document over the whole width.
 */
export type PropertyLayout = "line" | "text" | "code" | "document";

/**
 * Smallest width in px of a column in the property form. Every field must
 * render at it without overflow. A TIMESTAMP input still shows its whole value
 * and most labels stay on one line.
 */
export const PROPERTY_FIELD_MIN_WIDTH = 280;

/** Layout of each data type; `getPropertyLayout` also looks at the widget. */
export const PROPERTY_LAYOUT: Record<PropertyDataType, PropertyLayout> = {
  INTEGER: "line",
  REAL: "line",
  BOOLEAN: "line",
  DATE: "line",
  TIMESTAMP: "line",
  VARCHAR: "line",
  CONTROLLEDVOCABULARY: "line",
  MATERIAL: "line",
  HYPERLINK: "line",
  OBJECT: "line",
  ARRAY_INTEGER: "text",
  ARRAY_REAL: "text",
  ARRAY_STRING: "text",
  ARRAY_TIMESTAMP: "text",
  MULTILINE_VARCHAR: "text",
  XML: "code",
  JSON: "code",
};
