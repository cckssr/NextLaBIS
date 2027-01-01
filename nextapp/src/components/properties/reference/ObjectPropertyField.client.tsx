"use client";

import { Select } from "@mantine/core";

import type { SearchObjects } from "@/lib/objects/model";
import { requestObjects } from "@/lib/objects/objectRequests";
import {
  findObjectReference,
  objectReferenceValidator,
  type ObjectReferenceOption,
} from "@/lib/properties/codecs/objectCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { propertyInputProps } from "../base/propertyFieldIds";
import { usePropertyShellProps } from "../base/usePropertyShellProps";
import { ObjectSummary } from "./ObjectSummary";
import { OBJECT_SEARCH_TEXTS, useObjectSearch } from "./useObjectSearch";

export interface ObjectPropertyFieldProps extends PropertyFieldProps<string> {
  /**
   * Objects the value can refer to: those of the stored values, and those
   * picked since (`onPick`).
   */
  objects: readonly ObjectReferenceOption[];
  /**
   * The property type's `objectTypeCode`: the picker offers only objects of
   * this type, and a stored reference to another type shows an error.
   */
  objectTypeCode?: string;
  /** Finds the objects to offer; by default the server does. */
  onSearch?: SearchObjects;
  /** Called before `onChange` with the object behind the new value. */
  onPick?: (object: ObjectReferenceOption) => void;
}

/**
 * Field for `OBJECT` properties: a reference to one object.
 *
 * The value is the reference as text (permId, or identifier in older data);
 * the field resolves it against `objects`. View mode links to the object's
 * page with code, name and identifier. Edit mode searches all objects of the
 * server (`useObjectSearch`), limited to `objectTypeCode`, and always sets a
 * permId. A stored reference that does not resolve, or points to an
 * object of another type, is shown as text with an error in both modes and
 * stays selected in edit mode until the user picks an object. For the rest it
 * behaves like the picker of CONTROLLEDVOCABULARY.
 *
 * Parse with `objectCodec`; validate with `objectReferenceValidator`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * OBJECT.
 */
export function ObjectPropertyField(props: ObjectPropertyFieldProps) {
  const {
    code,
    value,
    onChange,
    onFocus,
    onBlur,
    mandatory = false,
    error,
    placeholder,
    hint,
    invalidValue,
    objects,
    objectTypeCode,
    onSearch = requestObjects,
    onPick,
  } = props;
  const shellProps = usePropertyShellProps(props);

  const resolved =
    value === null ? undefined : findObjectReference(value, objects);
  const referenceError =
    value === null
      ? null
      : objectReferenceValidator(objects, objectTypeCode)(value);
  const shownError = referenceError ?? error;

  // Only an object of the allowed type is selected as an option; any other
  // stored reference stays selected as text, with the error.
  const valid = resolved !== undefined && referenceError === null;
  const stale = valid ? undefined : (invalidValue ?? value ?? undefined);
  const selected = valid
    ? { value: resolved.permId, label: resolved.code }
    : stale !== undefined
      ? { value: stale, label: stale }
      : undefined;

  function pick(object: ObjectReferenceOption) {
    if (valid && object.permId === resolved.permId) return;
    onPick?.(object);
    onChange?.(object.permId);
  }
  const { failed, inputText, selectProps } = useObjectSearch({
    onSearch: (text) => onSearch({ text, objectTypeCode }),
    onPick: pick,
    selected,
    withType: !objectTypeCode,
  });
  const inputError = failed ? OBJECT_SEARCH_TEXTS.failed : shownError;

  return (
    <PropertyFieldShell
      {...shellProps}
      viewValue={
        invalidValue ??
        (resolved ? (
          <ObjectSummary object={resolved} link />
        ) : (
          (value ?? undefined)
        ))
      }
      // Always the permId, also for older data stored by identifier.
      copyText={valid ? resolved.permId : undefined}
      error={inputError}
    >
      {/* Picker that finds objects by code, name, identifier, and permId. */}
      <Select
        {...propertyInputProps(shellProps.inputId, {
          hint,
          error: inputError,
          mandatory,
        })}
        {...selectProps}
        name={code}
        value={selected?.value ?? null}
        onChange={(permId) =>
          permId === null ? onChange?.(null) : selectProps.onChange(permId)
        }
        onFocus={onFocus}
        onBlur={() => {
          // The clear button is only for the mouse. An empty input that the
          // user leaves means the same.
          if (selected && inputText.trim() === "") onChange?.(null);
          onBlur?.();
        }}
        clearable
        allowDeselect={false}
        placeholder={
          placeholder ??
          (objectTypeCode
            ? `Search ${objectTypeCode} objects`
            : "Search objects")
        }
      />
    </PropertyFieldShell>
  );
}
