"use client";

import { Badge, Group, Select, Stack, Text } from "@mantine/core";
import type {
  ComboboxItem,
  ComboboxLikeRenderOptionInput,
} from "@mantine/core";
import { useId, useMemo } from "react";

import type { VocabularyTerm } from "../../../lib/properties/model";
import {
  findVocabularyTerm,
  vocabularyTermValidator,
} from "../../../lib/properties/vocabularyCodecs";
import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { propertyInputProps } from "../shared/propertyFieldIds";
import { usePropertySelect } from "../shared/usePropertySelect";

export interface VocabularyPropertyFieldProps extends PropertyFieldProps<string> {
  /** The terms of the property type's vocabulary, in display order. */
  terms: VocabularyTerm[];
}

/** A term the user added that still awaits approval. */
function UnofficialBadge() {
  return (
    <Badge size="xs" variant="outline" color="gray" tt="none" flex="none">
      Unofficial
    </Badge>
  );
}

/** Label and code: users know codes like `CDSE` from the ELN. */
function termSearchText(item: ComboboxItem): string {
  return `${item.label} ${item.value}`;
}

/**
 * Field for `CONTROLLEDVOCABULARY` properties
 * ([#213](https://github.com/cckssr/NextLaBIS/issues/213)): a searchable
 * dropdown that shows the term label and stores the term code. Picker
 * behaviour (search, Enter, clearing, stale values) is `usePropertySelect`,
 * shared with the OBJECT picker.
 *
 * - The list shows each term's description under its label.
 * - Unofficial terms carry an "Unofficial" badge in the list and in view mode.
 * - The value is the stored code. The field checks it against `terms`
 *   itself (`vocabularyTermValidator`), case-insensitively: a code that is
 *   no term (any more) is shown with an error in both modes and stays
 *   selected in edit mode until the user picks a term.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * CONTROLLEDVOCABULARY.
 */
export function VocabularyPropertyField({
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
  readOnlyReason,
  error,
  placeholder,
  hint,
  invalidValue,
  id,
  terms,
}: VocabularyPropertyFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;

  const term = value === null ? undefined : findVocabularyTerm(terms, value);
  const shownError =
    (value === null ? null : vocabularyTermValidator(terms)(value)) ?? error;

  const items = useMemo<ComboboxItem[]>(
    () => terms.map((t) => ({ value: t.code, label: t.label })),
    [terms],
  );
  const select = usePropertySelect({
    items,
    searchText: termSearchText,
    value: term?.code ?? null,
    staleValue: term ? undefined : (invalidValue ?? value ?? undefined),
    onChange,
    onFocus,
    onBlur,
  });

  const termsByCode = useMemo(
    () => new Map(terms.map((t) => [t.code, t])),
    [terms],
  );

  function renderOption({
    option,
  }: ComboboxLikeRenderOptionInput<ComboboxItem>) {
    const optionTerm = termsByCode.get(option.value);
    return (
      <Stack gap={0} miw={0} flex={1}>
        <Group
          gap="xs"
          wrap="nowrap"
          justify="space-between"
          align="flex-start"
        >
          <Text size="sm" style={{ overflowWrap: "anywhere" }}>
            {option.label}
          </Text>
          {optionTerm?.official === false && <UnofficialBadge />}
        </Group>
        {optionTerm?.description && (
          <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
            {optionTerm.description}
          </Text>
        )}
      </Stack>
    );
  }

  const viewValue =
    invalidValue ??
    (term !== undefined ? (
      <Group gap="xs" wrap="nowrap">
        <span>{term.label}</span>
        {term.official === false && <UnofficialBadge />}
      </Group>
    ) : (
      (value ?? undefined)
    ));

  return (
    <PropertyFieldShell
      inputId={inputId}
      label={label}
      description={description}
      mandatory={mandatory}
      mode={mode}
      readOnly={readOnly}
      readOnlyReason={readOnlyReason}
      isEmpty={value === null && invalidValue === undefined}
      viewValue={viewValue}
      copyText={invalidValue === undefined ? term?.code : undefined}
      error={shownError}
    >
      {/* Picker that finds terms by label and code. */}
      <Select
        {...propertyInputProps(inputId, { hint, error: shownError, mandatory })}
        {...select}
        name={code}
        placeholder={
          placeholder ?? (terms.length === 0 ? "No terms" : "Select a term")
        }
        nothingFoundMessage="No matching term"
        renderOption={renderOption}
        comboboxProps={{ transitionProps: { duration: 0 } }}
      />
    </PropertyFieldShell>
  );
}
