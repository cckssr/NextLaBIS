"use client";

import { Badge, Group, Select, Stack, Text } from "@mantine/core";
import type {
  ComboboxItem,
  ComboboxLikeRenderOptionInput,
  OptionsFilter,
} from "@mantine/core";
import { useId, useMemo, useState } from "react";

import type { VocabularyTerm } from "../../lib/properties/model";
import { findVocabularyTerm } from "../../lib/properties/vocabularyCodecs";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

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

/**
 * Field for `CONTROLLEDVOCABULARY` properties
 * ([#213](https://github.com/cckssr/NextLaBIS/issues/213)): a searchable
 * dropdown that shows the term label and stores the term code.
 *
 * - The list is searched by label and code, and shows each term's
 *   description under its label.
 * - Unofficial terms carry an "Unofficial" badge in the list and in view mode.
 * - A stored code that is no term (any more) is not dropped: pass it as
 *   `invalidValue` (see `rawToVocabularyFieldState`). View mode shows it with
 *   the error; edit mode shows it selected, with the error, until the user
 *   picks a term.
 * - Mandatory fields cannot be cleared from the dropdown; optional ones have
 *   a clear button, and emptying the input and leaving it clears them too
 *   (the clear button is mouse-only). Missing mandatory values are
 *   form-level errors.
 * - Enter picks the only remaining match without arrow keys, like the
 *   OBJECT picker.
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
  error,
  placeholder,
  hint,
  invalidValue,
  id,
  terms,
}: VocabularyPropertyFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState(false);

  const term = value === null ? undefined : findVocabularyTerm(terms, value);
  const selected = value ?? invalidValue ?? null;

  const data = useMemo<ComboboxItem[]>(() => {
    const items = terms.map((t) => ({ value: t.code, label: t.label }));
    // Keeps a stored code that is no term in the list, so the input can show it.
    if (
      invalidValue !== undefined &&
      !items.some((i) => i.value === invalidValue)
    ) {
      items.unshift({ value: invalidValue, label: invalidValue });
    }
    return items;
  }, [terms, invalidValue]);

  const filter: OptionsFilter = ({ options, search: text }) => {
    const query = text.trim().toLowerCase();
    return (options as ComboboxItem[]).filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.value.toLowerCase().includes(query),
    );
  };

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
    term !== undefined ? (
      <Group gap="xs" wrap="nowrap">
        <span>{term.label}</span>
        {term.official === false && <UnofficialBadge />}
      </Group>
    ) : (
      invalidValue
    );

  return (
    <PropertyFieldShell
      inputId={inputId}
      label={label}
      description={description}
      mandatory={mandatory}
      mode={mode}
      readOnly={readOnly}
      isEmpty={value === null && invalidValue === undefined}
      viewValue={viewValue}
      error={error}
    >
      <Select
        {...propertyInputProps(inputId, { hint, error, mandatory })}
        name={code}
        data={data}
        value={selected}
        onChange={(next) => {
          if (next !== null && next === selected) return;
          onChange?.(next);
        }}
        onFocus={onFocus}
        searchValue={search}
        onSearchChange={setSearch}
        onBlur={() => {
          // Mantine restores the label when the search is emptied; an empty
          // input on blur means "unset", so keyboard users can clear too.
          if (!mandatory && selected !== null && search.trim() === "") {
            onChange?.(null);
          }
          onBlur?.();
        }}
        onKeyDown={(event) => {
          // Enter confirms the only remaining match when no option is
          // highlighted; with a highlighted option Mantine selects it.
          if (event.key !== "Enter" || search.trim() === "") return;
          const current = data.find((item) => item.value === selected);
          if (current?.label === search) return;
          if (event.currentTarget.getAttribute("aria-activedescendant")) return;
          const matches = filter({ options: data, search, limit: 2 });
          if (matches.length === 1 && "value" in matches[0]) {
            event.preventDefault();
            setSearch(matches[0].label);
            onChange?.(matches[0].value);
            setOpened(false);
          }
        }}
        dropdownOpened={opened}
        onDropdownOpen={() => setOpened(true)}
        onDropdownClose={() => setOpened(false)}
        placeholder={
          placeholder ?? (terms.length === 0 ? "No terms" : "Select a term")
        }
        searchable
        clearable={!mandatory}
        allowDeselect={false}
        nothingFoundMessage="No matching term"
        renderOption={renderOption}
        filter={filter}
        comboboxProps={{ transitionProps: { duration: 0 } }}
        autoComplete="off"
      />
    </PropertyFieldShell>
  );
}
