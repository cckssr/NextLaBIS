"use client";

import {
  Badge,
  Group,
  Select,
  Stack,
  Text,
  type ComboboxItem,
} from "@mantine/core";
import { useMemo } from "react";

import type { VocabularyTerm } from "@/lib/properties/model";
import {
  findVocabularyTerm,
  vocabularyTermValidator,
} from "@/lib/properties/codecs/vocabularyCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { propertyInputProps } from "../base/propertyFieldIds";
import { usePropertySelect } from "../base/usePropertySelect";
import { usePropertyShellProps } from "../base/usePropertyShellProps";

export interface VocabularyPropertyFieldProps extends PropertyFieldProps<string> {
  /** The terms of the property type's vocabulary, in display order. */
  terms: VocabularyTerm[];
}

/** A term the user added that still awaits approval. */
export function UnofficialBadge() {
  return (
    <Badge size="xs" variant="outline" color="gray" tt="none" flex="none">
      Unofficial
    </Badge>
  );
}

/**
 * One entry of the list. `term` is missing for a stored code that is no term
 * (any more): only its text is shown.
 */
export function TermOption({
  label,
  term,
}: {
  label: string;
  term?: VocabularyTerm;
}) {
  return (
    <Stack gap={0} miw={0} flex={1}>
      {/* Label, and a badge for an unofficial term. */}
      <Group gap="xs" wrap="nowrap" justify="space-between" align="flex-start">
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          {label}
        </Text>
        {term?.official === false && <UnofficialBadge />}
      </Group>
      {/* What the term means. */}
      {term?.description && (
        <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {term.description}
        </Text>
      )}
    </Stack>
  );
}

/** Label and code: users know codes like `CDSE` from the ELN. */
export function termSearchText(item: ComboboxItem): string {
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
export function VocabularyPropertyField(props: VocabularyPropertyFieldProps) {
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
    terms,
  } = props;
  const shellProps = usePropertyShellProps(props);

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
    nothingFound: "No matching term",
    onChange,
    onFocus,
    onBlur,
  });

  const termsByCode = useMemo(
    () => new Map(terms.map((t) => [t.code, t])),
    [terms],
  );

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
      {...shellProps}
      viewValue={viewValue}
      copyText={invalidValue === undefined ? term?.code : undefined}
      error={shownError}
    >
      {/* Picker that finds terms by label and code. */}
      <Select
        {...propertyInputProps(shellProps.inputId, {
          hint,
          error: shownError,
          mandatory,
        })}
        {...select}
        name={code}
        placeholder={
          placeholder ?? (terms.length === 0 ? "No terms" : "Select a term")
        }
        renderOption={({ option }: { option: ComboboxItem }) => (
          <TermOption
            label={option.label}
            term={termsByCode.get(option.value)}
          />
        )}
        comboboxProps={{ transitionProps: { duration: 0 } }}
      />
    </PropertyFieldShell>
  );
}
