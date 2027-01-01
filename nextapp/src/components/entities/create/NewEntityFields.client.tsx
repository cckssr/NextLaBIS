"use client";

import { Fieldset, SimpleGrid, TextInput } from "@mantine/core";
import { useCallback, useMemo, useRef, useState } from "react";

import {
  normalizeEntityCode,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type { CreatableKind, EntityPlace } from "@/lib/entities/newEntity";
import { useFieldLeave } from "@/components/properties/form/useFieldLeave";
import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";
import { PLACE_LABELS, PlaceSelect } from "./PlaceSelect.client";

/** Place and code of a new entity. */
export interface NewEntityIdentity {
  /** The place (`toPlaceId`), `null` until one is chosen. */
  placeId: string | null;
  /** Empty if openBIS generates it. */
  code: string;
}

export interface NewEntityFieldsProps {
  kind: CreatableKind | "SPACE";
  /** Not for spaces: nothing is above them. */
  places?: readonly EntityPlace[];
  /**
   * Start of the codes openBIS generates, if it is known already. Not for
   * spaces and projects: they always need a code.
   */
  generatedCodePrefix?: string;
  /** Values at the start; discarding goes back to them. */
  initial: NewEntityIdentity;
  value: NewEntityIdentity;
  onChange: (value: NewEntityIdentity) => void;
}

/**
 * What every new entity needs: the place it is in, and its code. A part of the
 * edit mode, like the properties.
 *
 * - The place is found by name, code, and path.
 *   A space has none.
 * - The code can stay empty, except for spaces and projects; openBIS generates
 *   one then.
 */
export function NewEntityFields({
  kind,
  places = [],
  generatedCodePrefix,
  initial,
  value,
  onChange,
}: NewEntityFieldsProps) {
  const hasPlace = kind !== "SPACE";
  const placeLabel = hasPlace ? PLACE_LABELS[kind] : "";
  const placeRequired = `Choose a ${placeLabel.toLowerCase()}`;
  const isCodeRequired = kind === "PROJECT" || kind === "SPACE";
  const placeRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);

  function setPlace(placeId: string | null) {
    onChange({ ...value, placeId });
    setPlaceError(null);
  }

  const placeChanged = value.placeId !== initial.placeId;
  const codeChanged = value.code !== initial.code;
  const fields = useMemo(
    () =>
      [
        {
          key: "new-entity-place",
          label: placeLabel,
          changed: placeChanged,
          hasError: placeError !== null,
        },
        {
          key: "new-entity-code",
          label: "Code",
          changed: codeChanged,
          hasError: codeError !== null,
        },
      ].filter((field) => field.changed || field.hasError),
    [placeLabel, placeChanged, codeChanged, placeError, codeError],
  );

  const checkCode = useCallback(
    (input: string) => {
      const code = normalizeEntityCode(input);
      return isCodeRequired && !code ? "Required" : validateEntityCode(code);
    },
    [isCodeRequired],
  );

  /** Shows errors of the code and place; `true` if there are any. */
  function check(): boolean {
    const nextPlaceError =
      hasPlace && value.placeId === null ? placeRequired : null;
    const nextCodeError = checkCode(value.code);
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
        (key === "new-entity-place" ? placeRef : codeRef).current?.focus(),
    },
  );

  // As for properties: a field shows its error once the user has left it.
  const trackLeaving = useFieldLeave(
    useCallback(
      (field: string) => {
        if (field === "place") {
          setPlaceError(value.placeId === null ? placeRequired : null);
        } else {
          // Keep what openBIS said about the same code.
          setCodeError((current) => checkCode(value.code) ?? current);
        }
      },
      [value, placeRequired, checkCode],
    ),
  );

  const codeHint = isCodeRequired
    ? "Letters, digits, “_”, “-”, and “.”. It cannot be changed later."
    : `Leave empty for the next free one${generatedCodePrefix ? `, starting with ${generatedCodePrefix}` : ""}.`;

  return (
    <Fieldset variant="unstyled" mx={0} miw={0} disabled={saving}>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        {/* Where the entity will be. */}
        {hasPlace && (
          <div {...trackLeaving("place")}>
            <PlaceSelect
              ref={placeRef}
              label={placeLabel}
              places={places}
              value={value.placeId}
              onChange={setPlace}
              error={placeError}
            />
          </div>
        )}
        {/* Its code; empty if it should be generated. */}
        <div {...trackLeaving("code")}>
          <TextInput
            ref={codeRef}
            label="Code"
            withAsterisk={isCodeRequired}
            aria-required={isCodeRequired}
            placeholder={isCodeRequired ? undefined : "Generated"}
            description={codeHint}
            inputWrapperOrder={["label", "input", "description", "error"]}
            error={codeError}
            value={value.code}
            onChange={(event) => {
              onChange({ ...value, code: event.currentTarget.value });
              setCodeError(null);
            }}
            onBlur={() =>
              onChange({ ...value, code: normalizeEntityCode(value.code) })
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
