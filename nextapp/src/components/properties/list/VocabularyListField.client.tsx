"use client";

import { MultiSelect, Pill, type ComboboxItem } from "@mantine/core";
import { useMemo, useState, type KeyboardEvent } from "react";

import {
  findVocabularyTerm,
  vocabularyTermValidator,
} from "@/lib/properties/codecs/vocabularyCodecs";
import type { VocabularyTerm } from "@/lib/properties/model";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import { propertyInputProps } from "../base/propertyFieldIds";
import { filterByWords, pickerListProps } from "../base/usePropertySelect";
import { usePropertyShellProps } from "../base/usePropertyShellProps";
import { PickedOption } from "../reference/PickedOption";
import {
  TermOption,
  termSearchText,
  UnofficialBadge,
} from "../reference/VocabularyPropertyField.client";
import classes from "./ListPropertyField.module.css";

export interface VocabularyListFieldProps extends PropertyFieldProps<
  readonly string[]
> {
  /** The terms of the property type's vocabulary, in display order. */
  terms: VocabularyTerm[];
}

/**
 * Input for multi-value `CONTROLLEDVOCABULARY` properties
 * ([#749](https://github.com/cckssr/NextLaBIS/issues/749)): the chosen terms
 * are pills in the input. To show them, use
 * [ListPropertyField](?path=/docs/properties-fields-listpropertyfield--docs).
 *
 * It searches like the
 * [field of a single term](?path=/docs/properties-fields-vocabularypropertyfield--docs),
 * and the list stays open for the next term, with a check mark at the chosen
 * ones. A term is removed with its
 * button, by picking it again, or with Backspace in the empty input. A stored
 * code that is no term any more stays, with an error, until it is removed.
 *
 * Decisions: Storybook page "Properties/Introduction", section Lists.
 */
export function VocabularyListField(props: VocabularyListFieldProps) {
  const { code, onChange, onFocus, onBlur, mandatory, hint, terms } = props;
  const shellProps = usePropertyShellProps(props);
  const [search, setSearch] = useState("");

  // openBIS ignores the case of codes, the options do not.
  const codes = (props.value ?? []).map(
    (stored) => findVocabularyTerm(terms, stored)?.code ?? stored,
  );
  const unknown = codes.filter((stored) => !findVocabularyTerm(terms, stored));
  const error =
    unknown.length > 0
      ? vocabularyTermValidator(terms)(unknown[0])
      : props.error;

  const items = useMemo<ComboboxItem[]>(
    () => terms.map((term) => ({ value: term.code, label: term.label })),
    [terms],
  );
  const filter = useMemo(
    () =>
      filterByWords(
        new Map(
          items.map((item) => [item.value, termSearchText(item).toLowerCase()]),
        ),
      ),
    [items],
  );

  const change = (next: readonly string[]) =>
    onChange?.(next.length > 0 ? next : null);

  /** Enter picks the only match without arrow keys. */
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || search.trim() === "") return;
    // Mantine picks the highlighted option itself.
    if (event.currentTarget.getAttribute("aria-activedescendant")) return;
    event.preventDefault();
    const matches = filter({ options: items, search, limit: 2 });
    if (matches.length !== 1 || !("value" in matches[0])) return;
    const picked = matches[0].value;
    setSearch("");
    if (!codes.includes(picked)) change([...codes, picked]);
  }

  return (
    <PropertyFieldShell {...shellProps}>
      {/* The chosen terms, and the search for more. */}
      <MultiSelect
        {...propertyInputProps(shellProps.inputId, { hint, error, mandatory })}
        {...pickerListProps("No matching term")}
        name={code}
        data={items}
        value={codes}
        onChange={change}
        onFocus={onFocus}
        onBlur={onBlur}
        searchable
        searchValue={search}
        onSearchChange={setSearch}
        onKeyDown={handleKeyDown}
        filter={filter}
        autoComplete="off"
        spellCheck={false}
        placeholder={
          props.placeholder ??
          (terms.length === 0
            ? "No terms"
            : codes.length === 0
              ? "Select terms"
              : undefined)
        }
        renderPill={({ value, onRemove }) => {
          const term = findVocabularyTerm(terms, String(value));
          const label = term?.label ?? String(value);
          return (
            <Pill
              withRemoveButton
              onRemove={onRemove}
              removeButtonProps={{ title: `Remove ${label}` }}
              classNames={{
                root: classes.pill,
                label: classes.pillLabel,
                remove: classes.pillRemove,
              }}
            >
              {label}
              {term?.official === false && <UnofficialBadge />}
            </Pill>
          );
        }}
        renderOption={({ option, checked }) => (
          <PickedOption picked={checked === true}>
            <TermOption
              label={option.label}
              term={findVocabularyTerm(terms, option.value)}
            />
          </PickedOption>
        )}
        comboboxProps={{ transitionProps: { duration: 0 } }}
      />
    </PropertyFieldShell>
  );
}
