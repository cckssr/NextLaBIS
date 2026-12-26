"use client";

import {
  Fieldset,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  type ComboboxItem,
} from "@mantine/core";
import { useCallback, useMemo, useRef, useState } from "react";

import type { ObjectPlace } from "@/lib/objects/model";
import {
  normalizeObjectCode,
  validateObjectCode,
} from "@/lib/objects/objectCode";
import { useFieldLeave } from "@/components/properties/form/useFieldLeave";
import { usePropertySelect } from "@/components/properties/base/usePropertySelect";
import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";

/** Places shown at once; typing narrows the list. */
const PLACE_LIMIT = 50;

const PLACE_REQUIRED = "Choose a project or collection";

/** Place and code of a new object. */
export interface NewObjectIdentity {
  /** permId of a project or a collection, `null` until one is chosen. */
  placeId: string | null;
  /** Empty if openBIS generates it. */
  code: string;
}

export interface NewObjectFieldsProps {
  places: readonly ObjectPlace[];
  /** Start of the codes openBIS generates for the type. */
  generatedCodePrefix: string;
  /** Values at the start; discarding goes back to them. */
  initial: NewObjectIdentity;
  value: NewObjectIdentity;
  onChange: (value: NewObjectIdentity) => void;
}

/**
 * What a new object needs besides its properties: the project or collection
 * it is in, and its code. A part of the edit mode, like the properties.
 *
 * - The place is found by name, code, and path.
 * - The code can stay empty; openBIS generates one then.
 */
export function NewObjectFields({
  places,
  generatedCodePrefix,
  initial,
  value,
  onChange,
}: NewObjectFieldsProps) {
  const placeRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const byId = useMemo(
    () => new Map(places.map((place) => [place.permId as string, place])),
    [places],
  );
  const items = useMemo(
    () =>
      places.map(({ permId, name, code }) => ({
        value: permId,
        label: name ?? code,
      })),
    [places],
  );
  const place = value.placeId ? byId.get(value.placeId) : undefined;

  function setPlace(placeId: string | null) {
    onChange({ ...value, placeId });
    setPlaceError(null);
  }
  const select = usePropertySelect({
    items,
    searchText: (item: ComboboxItem) => {
      const { name, identifier } = byId.get(item.value) ?? {};
      return `${name ?? ""} ${identifier ?? ""}`;
    },
    value: value.placeId,
    nothingFound: "No matching project or collection",
    onChange: setPlace,
  });

  const placeChanged = value.placeId !== initial.placeId;
  const codeChanged = value.code !== initial.code;
  const fields = useMemo(
    () =>
      [
        {
          key: "new-object-place",
          label: "Project or collection",
          changed: placeChanged,
          hasError: placeError !== null,
        },
        {
          key: "new-object-code",
          label: "Code",
          changed: codeChanged,
          hasError: codeError !== null,
        },
      ].filter((field) => field.changed || field.hasError),
    [placeChanged, codeChanged, placeError, codeError],
  );

  /** Shows errors of the code and place; `true` if there are any. */
  function check(): boolean {
    const nextPlaceError = value.placeId === null ? PLACE_REQUIRED : null;
    const nextCodeError = validateObjectCode(normalizeObjectCode(value.code));
    setPlaceError(nextPlaceError);
    setCodeError(nextCodeError);
    return nextPlaceError !== null || nextCodeError !== null;
  }

  const { saving } = useEntityEditPart(
    { fields, locked: false, backup: "none" },
    {
      prepare: () => (check() ? null : {}),
      applyResult: (result) => {
        setCodeError(result.ok ? null : (result.codeError ?? null));
        return [];
      },
      discard: () => {
        onChange(initial);
        setPlaceError(null);
        setCodeError(null);
        return () => {
          onChange(value);
          setPlaceError(placeError);
          setCodeError(codeError);
        };
      },
      focus: () => placeRef.current?.focus(),
      focusFirstError: () => {
        const input = placeError ? placeRef : codeError ? codeRef : null;
        input?.current?.focus();
        return input !== null;
      },
      focusField: (key) =>
        (key === "new-object-place" ? placeRef : codeRef).current?.focus(),
    },
  );

  // As for properties: a field shows its error once the user has left it.
  const trackLeaving = useFieldLeave(
    useCallback(
      (field: string) => {
        if (field === "place") {
          setPlaceError(value.placeId === null ? PLACE_REQUIRED : null);
        } else {
          // Keep what openBIS said about the same code.
          setCodeError(
            (current) =>
              validateObjectCode(normalizeObjectCode(value.code)) ?? current,
          );
        }
      },
      [value],
    ),
  );

  return (
    <Fieldset variant="unstyled" mx={0} miw={0} disabled={saving}>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        {/* Where the object will be. */}
        <div {...trackLeaving("place")}>
          <Select
            {...select}
            ref={placeRef}
            label="Project or collection"
            withAsterisk
            aria-required
            placeholder="Search by name or code"
            description={place?.identifier}
            inputWrapperOrder={["label", "input", "description", "error"]}
            error={placeError}
            limit={PLACE_LIMIT}
            renderOption={({ option }) => {
              const optionPlace = byId.get(option.value);
              return (
                <Stack gap={0} miw={0} style={{ overflowWrap: "anywhere" }}>
                  <Text size="sm">{option.label}</Text>
                  <Text size="xs" c="dimmed">
                    {optionPlace?.identifier}
                  </Text>
                </Stack>
              );
            }}
          />
        </div>
        {/* Its code, if it should not be generated. */}
        <div {...trackLeaving("code")}>
          <TextInput
            ref={codeRef}
            label="Code"
            placeholder="Generated"
            description={`Leave empty for the next free one, starting with ${generatedCodePrefix}.`}
            inputWrapperOrder={["label", "input", "description", "error"]}
            error={codeError}
            value={value.code}
            onChange={(event) => {
              onChange({ ...value, code: event.currentTarget.value });
              setCodeError(null);
            }}
            onBlur={() =>
              onChange({ ...value, code: normalizeObjectCode(value.code) })
            }
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
      </SimpleGrid>
    </Fieldset>
  );
}
