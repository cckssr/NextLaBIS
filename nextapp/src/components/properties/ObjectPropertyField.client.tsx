"use client";

import {
  Anchor,
  Select,
  Stack,
  Text,
  type ComboboxItem,
  type ComboboxParsedItem,
  type OptionsFilter,
} from "@mantine/core";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

import {
  findObjectReference,
  objectHref,
  objectReferenceValidator,
  type ObjectReferenceOption,
} from "../../lib/properties/objectReference";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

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

function searchText(object: ObjectReferenceOption): string {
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
 * object of another type, is shown as text with an error in both modes.
 *
 * Parse with `objectCodec`; validate with `objectReferenceValidator`.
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
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState(false);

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
  const data = useMemo(
    () =>
      candidates.map((object) => ({
        value: object.permId,
        label: object.code,
      })),
    [candidates],
  );

  const filter: OptionsFilter<string> = ({ options, search, limit }) => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (options as ComboboxParsedItem<string>[]).filter((item) => {
      if (!("value" in item)) return false;
      const object = byPermId.get(item.value);
      if (!object) return false;
      const text = searchText(object);
      return words.every((word) => text.includes(word));
    });
    return matches.slice(0, limit);
  };

  // Only an object of the allowed type is selected in the picker; anything
  // else stays out of the input and shows through the error.
  const selected =
    resolved && byPermId.has(resolved.permId) && !referenceError
      ? resolved.permId
      : null;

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
      error={shownError}
    >
      <Select
        {...propertyInputProps(inputId, { hint, error: shownError, mandatory })}
        name={code}
        data={data}
        value={selected}
        onChange={(next) => onChange?.(next)}
        onFocus={onFocus}
        searchValue={search}
        onSearchChange={setSearch}
        onBlur={() => {
          // Mantine restores the label when the search is emptied; an empty
          // input on blur means "unset", so keyboard users can clear too.
          if (selected !== null && search.trim() === "") onChange?.(null);
          onBlur?.();
        }}
        styles={{
          option: {
            // Mantine fills the keyboard-highlighted option with the primary
            // colour and white text, which makes the dimmed secondary text
            // unreadable. Re-point both variables to a light fill.
            "--mantine-primary-color-filled":
              "light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5))",
            "--mantine-color-white": "var(--mantine-color-text)",
          },
        }}
        onKeyDown={(event) => {
          // Enter confirms the only remaining match when no option is
          // highlighted; with a highlighted option Mantine selects it.
          if (event.key !== "Enter" || search.trim() === "") return;
          if (selected !== null && byPermId.get(selected)?.code === search) {
            return;
          }
          if (event.currentTarget.getAttribute("aria-activedescendant")) return;
          const matches = filter({
            options: data,
            search,
            limit: 2,
          }) as ComboboxItem[];
          if (matches.length === 1) {
            event.preventDefault();
            setSearch(matches[0].label);
            onChange?.(matches[0].value);
            setOpened(false);
          }
        }}
        dropdownOpened={opened}
        onDropdownOpen={() => setOpened(true)}
        onDropdownClose={() => setOpened(false)}
        searchable
        clearable
        filter={filter}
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
        autoComplete="off"
        spellCheck={false}
      />
    </PropertyFieldShell>
  );
}
