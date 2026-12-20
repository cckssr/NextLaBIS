"use client";

import { Anchor, Select, Stack, Text, type ComboboxItem } from "@mantine/core";
import Link from "next/link";
import { useCallback, useId, useMemo } from "react";

import {
  findObjectReference,
  objectHref,
  objectReferenceValidator,
  type ObjectReferenceOption,
} from "../../lib/properties/objectCodecs";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";
import { usePropertySelect } from "./usePropertySelect";

/** Options shown at once; typing narrows the list. */
const OPTION_LIMIT = 50;

export interface ObjectPropertyFieldProps extends PropertyFieldProps<string> {
  /**
   * Objects the field can resolve and offer. Phase 1: mock objects. Phase 2:
   * the referenced object plus the results of a server-side search.
   */
  objects: readonly ObjectReferenceOption[];
  /**
   * The property type's `objectTypeCode`: the picker offers only objects of
   * this type, and a stored reference to another type shows an error.
   */
  objectTypeCode?: string;
}

function objectSearchText(object: ObjectReferenceOption): string {
  return [object.code, object.name, object.identifier, object.permId]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Code and name of an object, with its identifier below. */
function ObjectSummary({
  object,
  link,
}: {
  object: ObjectReferenceOption;
  link: boolean;
}) {
  return (
    <Stack gap={0} miw={0}>
      <Text component="div" size="sm" style={{ overflowWrap: "anywhere" }}>
        {link ? (
          <Anchor
            component={Link}
            href={objectHref(object)}
            size="sm"
            fw={500}
            // The theme's primary grey is too light for text; underline
            // marks the link, since the colour does not.
            c="primary.9"
            underline="always"
          >
            {object.code}
          </Anchor>
        ) : (
          <Text component="span" size="sm" fw={500}>
            {object.code}
          </Text>
        )}
        {object.name && (
          <Text component="span" size="sm" c="dimmed">
            {" · "}
            {object.name}
          </Text>
        )}
      </Text>
      <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
        {object.identifier}
      </Text>
    </Stack>
  );
}

/**
 * Field for `OBJECT` properties: a reference to one object.
 *
 * The value is the reference as text (permId, or identifier in older data);
 * the field resolves it against `objects`. View mode links to the object's
 * page with code, name and identifier. Edit mode is a searchable picker
 * (code, name, identifier, permId) limited to `objectTypeCode`; it always
 * sets a permId. A stored reference that does not resolve, or points to an
 * object of another type, is shown as text with an error in both modes and
 * stays selected in edit mode until the user picks an object. Picker
 * behaviour is `usePropertySelect`, shared with CONTROLLEDVOCABULARY.
 *
 * Parse with `objectCodec`; validate with `objectReferenceValidator`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * OBJECT.
 */
export function ObjectPropertyField({
  code,
  label,
  description,
  value,
  onChange,
  onFocus,
  onBlur,
  mode = "view",
  mandatory = false,
  readOnly = false,
  error,
  placeholder,
  hint,
  invalidValue,
  id,
  objects,
  objectTypeCode,
}: ObjectPropertyFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;

  const resolved =
    value === null ? undefined : findObjectReference(value, objects);
  const referenceError =
    value === null
      ? null
      : objectReferenceValidator(objects, objectTypeCode)(value);
  const shownError = referenceError ?? error;

  const candidates = useMemo(
    () =>
      objectTypeCode
        ? objects.filter((object) => object.objectTypeCode === objectTypeCode)
        : objects,
    [objects, objectTypeCode],
  );
  const byPermId = useMemo(
    () => new Map(candidates.map((object) => [object.permId, object])),
    [candidates],
  );
  const items = useMemo(
    () =>
      candidates.map((object) => ({
        value: object.permId,
        label: object.code,
      })),
    [candidates],
  );
  const searchText = useCallback(
    (item: ComboboxItem) => {
      const object = byPermId.get(item.value);
      return object ? objectSearchText(object) : item.label;
    },
    [byPermId],
  );

  // Only an object of the allowed type is selected as an option; any other
  // stored reference stays selected as text, with the error.
  const valid = resolved !== undefined && referenceError === null;
  const select = usePropertySelect({
    items,
    searchText,
    value: valid ? resolved.permId : null,
    staleValue: valid ? undefined : (invalidValue ?? value ?? undefined),
    onChange,
    onFocus,
    onBlur,
  });

  return (
    <PropertyFieldShell
      inputId={inputId}
      label={label}
      description={description}
      mandatory={mandatory}
      mode={mode}
      readOnly={readOnly}
      isEmpty={value === null && invalidValue === undefined}
      viewValue={
        invalidValue ??
        (resolved ? (
          <ObjectSummary object={resolved} link />
        ) : (
          (value ?? undefined)
        ))
      }
      // Always the permId, also for older data stored by identifier
      // (Cedric); only an unresolved reference is copied as stored.
      copyText={resolved?.permId ?? invalidValue ?? value ?? undefined}
      error={shownError}
    >
      <Select
        {...propertyInputProps(inputId, { hint, error: shownError, mandatory })}
        {...select}
        name={code}
        limit={OPTION_LIMIT}
        nothingFoundMessage="No matching objects"
        placeholder={
          placeholder ??
          (objectTypeCode
            ? `Search ${objectTypeCode} objects`
            : "Search objects")
        }
        renderOption={({ option }: { option: ComboboxItem }) => {
          const object = byPermId.get(option.value);
          return object ? (
            <ObjectSummary object={object} link={false} />
          ) : (
            option.label
          );
        }}
      />
    </PropertyFieldShell>
  );
}
