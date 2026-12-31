"use client";

import { lazy, memo, Suspense, type ReactNode } from "react";

import { isRichTextProperty } from "@/lib/richText/richTextValue";
import { getEntryType } from "@/lib/properties/listProperty";
import type { InvalidStoredValue } from "@/lib/properties/form/formValues";
import type { MaterialReference } from "@/lib/properties/codecs/materialCodecs";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValue,
} from "@/lib/properties/model";
import type { SearchObjects } from "@/lib/objects/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import {
  getPropertyLock,
  isRepeated,
  PROPERTY_LOCK_TEXT,
} from "@/lib/properties/form/propertyAccess";
import { MaterialPropertyField } from "../reference/MaterialPropertyField";
import {
  ObjectPropertyField,
  type ObjectPropertyFieldProps,
} from "../reference/ObjectPropertyField.client";
import { VocabularyPropertyField } from "../reference/VocabularyPropertyField.client";
import { BooleanPropertyField } from "../scalar/BooleanPropertyField.client";
import { DatePropertyField } from "../scalar/DatePropertyField.client";
import { HyperlinkPropertyField } from "../scalar/HyperlinkPropertyField.client";
import { IntegerPropertyField } from "../scalar/IntegerPropertyField.client";
import { MultilineVarcharPropertyField } from "../scalar/MultilineVarcharPropertyField.client";
import { RealPropertyField } from "../scalar/RealPropertyField.client";
import { TimestampPropertyField } from "../scalar/TimestampPropertyField.client";
import { VarcharPropertyField } from "../scalar/VarcharPropertyField.client";
import type { PropertyFieldMode } from "../base/PropertyFieldProps";
import {
  ArrayPropertyField,
  type ArrayValue,
} from "../list/ArrayPropertyField.client";
import { ListPropertyField } from "../list/ListPropertyField.client";
import { ObjectListField } from "../list/ObjectListField.client";
import {
  RepeatedPropertyField,
  type EntryFieldProps,
} from "../list/RepeatedPropertyField.client";
import { VocabularyListField } from "../list/VocabularyListField.client";
import { JsonPropertyField } from "../structured/JsonPropertyField.client";
import { XmlPropertyField } from "../structured/XmlPropertyField.client";

/** Few types have rich text, so only their pages load what it needs. */
const RichTextPropertyField = lazy(() =>
  import("../scalar/RichTextPropertyField.client").then((module) => ({
    default: module.RichTextPropertyField,
  })),
);

const NO_OBJECTS = { objects: [] };

export interface PropertyFieldComponentProps {
  assignment: PropertyAssignment;
  /** Key of the property in the form state; passed back to the callbacks. */
  fieldKey: string;
  /** Id of the input. */
  id: string;
  /** Typed value from the form state; `null` when unset. */
  value: unknown;
  /** Set while the stored value does not parse. */
  invalid?: InvalidStoredValue;
  /** Raw value, which the field of a list shows. */
  raw?: RawPropertyValue;
  mode: PropertyFieldMode;
  /** Form-level or server error. */
  error?: string | null;
  /** Objects the value of an OBJECT property can refer to. */
  objects: readonly ObjectReferenceOption[];
  /** Finds objects for an OBJECT property; by default the server does. */
  onSearchObjects?: SearchObjects;
  /** An object was chosen; it belongs into `objects`. */
  onPickObject?: (object: ObjectReferenceOption) => void;
  onChange: (fieldKey: string, value: unknown) => void;
  onValidationChange: (fieldKey: string, error: string | null) => void;
  /** Input text that does not parse, for the local draft. */
  onInvalidInput?: (fieldKey: string, text: string) => void;
}

/**
 * The input of one value, or of one array: of a property that holds a single
 * one, or of an entry of a multi-value property.
 *
 * @param value - Typed value; the codec registry guarantees its type
 */
export function renderValueField(
  propertyType: PropertyTypeDefinition,
  common: EntryFieldProps,
  value: unknown,
  objectProps: Pick<
    ObjectPropertyFieldProps,
    "objects" | "onSearch" | "onPick"
  > = NO_OBJECTS,
): ReactNode {
  const text = value as string | null;

  if (isRichTextProperty(propertyType)) {
    return (
      <Suspense fallback={null}>
        <RichTextPropertyField {...common} value={text} />
      </Suspense>
    );
  }

  switch (propertyType.dataType) {
    case "INTEGER":
      return (
        <IntegerPropertyField {...common} value={value as bigint | null} />
      );
    case "REAL":
      return <RealPropertyField {...common} value={value as number | null} />;
    case "BOOLEAN":
      return (
        <BooleanPropertyField {...common} value={value as boolean | null} />
      );
    case "VARCHAR":
      return <VarcharPropertyField {...common} value={text} />;
    case "MULTILINE_VARCHAR":
      return <MultilineVarcharPropertyField {...common} value={text} />;
    case "HYPERLINK":
      return <HyperlinkPropertyField {...common} value={text} />;
    case "DATE":
      return <DatePropertyField {...common} value={text} />;
    case "TIMESTAMP":
      return <TimestampPropertyField {...common} value={text} />;
    case "CONTROLLEDVOCABULARY":
      return (
        <VocabularyPropertyField
          {...common}
          value={text}
          terms={propertyType.vocabularyTerms ?? []}
        />
      );
    case "OBJECT":
      return (
        <ObjectPropertyField
          {...common}
          value={text}
          {...objectProps}
          objectTypeCode={propertyType.objectTypeCode}
        />
      );
    case "MATERIAL":
      return (
        <MaterialPropertyField
          {...common}
          value={value as MaterialReference | null}
        />
      );
    case "XML":
      return <XmlPropertyField {...common} value={text} />;
    case "JSON":
      return <JsonPropertyField {...common} value={text} />;
    case "ARRAY_INTEGER":
    case "ARRAY_REAL":
    case "ARRAY_STRING":
    case "ARRAY_TIMESTAMP":
      return (
        <ArrayPropertyField
          {...common}
          dataType={propertyType.dataType}
          value={value as ArrayValue | null}
        />
      );
  }
}

/**
 * Renders the field of one property: the single place that maps a property
 * type to its component (decision 29 in "Properties/Introduction"). A widget
 * (`metaData.custom_widget`) is chosen before the data type; one without a
 * field here leaves the choice to the data type.
 *
 * Locked properties (`getPropertyLock`) are read-only and name the reason.
 * Multi-value and `ARRAY_*` properties share the field that shows lists; to
 * edit one, there is a field per kind of entry.
 *
 * Memoized: in a form with 100 properties, typing renders only one field.
 */
export const PropertyField = memo(function PropertyField({
  assignment,
  fieldKey,
  id,
  value,
  invalid,
  raw,
  mode,
  error,
  objects,
  onSearchObjects,
  onPickObject,
  onChange,
  onValidationChange,
  onInvalidInput,
}: PropertyFieldComponentProps) {
  const { propertyType, mandatory } = assignment;
  const lock = getPropertyLock(assignment, raw);
  const readOnly = lock !== null;
  const readOnlyReason = lock === null ? undefined : PROPERTY_LOCK_TEXT[lock];

  const common = {
    id,
    code: propertyType.code,
    label: propertyType.label,
    description: propertyType.description,
    // No required marker on a field the user cannot fill in.
    mandatory: mandatory && !readOnly,
    mode,
    readOnly,
    readOnlyReason,
    error: error ?? invalid?.error,
    invalidValue: invalid?.text,
    onChange: (next: unknown) => onChange(fieldKey, next),
    onValidationChange: (next: string | null) =>
      onValidationChange(fieldKey, next),
    onInvalidInput: (text: string) => onInvalidInput?.(fieldKey, text),
  };
  if (getEntryType(propertyType)) {
    if (mode === "edit" && !readOnly) {
      // Types without a field for several values are locked.
      if (isRepeated(propertyType)) {
        return (
          <RepeatedPropertyField
            {...common}
            propertyType={propertyType}
            value={value as readonly unknown[] | null}
            renderEntry={renderValueField}
          />
        );
      }
      if (propertyType.dataType === "CONTROLLEDVOCABULARY") {
        return (
          <VocabularyListField
            {...common}
            value={value as readonly string[] | null}
            terms={propertyType.vocabularyTerms ?? []}
          />
        );
      }
      if (propertyType.dataType === "OBJECT") {
        return (
          <ObjectListField
            {...common}
            value={value as readonly string[] | null}
            objects={objects}
            onSearch={onSearchObjects}
            onPick={onPickObject}
            objectTypeCode={propertyType.objectTypeCode}
          />
        );
      }
      return renderValueField(propertyType, common, value);
    }
    return (
      <ListPropertyField
        id={id}
        propertyType={propertyType}
        raw={raw}
        mode={mode}
        readOnlyReason={readOnlyReason}
        error={error}
        objects={objects}
      />
    );
  }

  return renderValueField(propertyType, common, value, {
    objects,
    onSearch: onSearchObjects,
    onPick: onPickObject,
  });
});
