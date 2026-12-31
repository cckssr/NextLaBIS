"use client";

import {
  Group,
  Loader,
  MultiSelect,
  Select,
  TagsInput,
  Text,
  TextInput,
} from "@mantine/core";
import { useEffect, useEffectEvent, useState } from "react";

import { PropertyDatePopover } from "@/components/properties/scalar/PropertyDatePopover.client";
import { parseDateText } from "@/lib/properties/format/dateTime";
import { valueInputOf } from "@/lib/search/advanced/comparisons";
import { TIME_UNITS, type Condition } from "@/lib/search/advanced/queryTree";
import type { ChoiceSource } from "@/lib/search/model";
import type { FilterField } from "@/lib/search/searchFilters";
import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";
import { SearchHelpButton } from "../SearchHelpButton.client";
import { PatternTips } from "./PatternTips.client";

/** Choices shown at once; typing narrows the list. */
const CHOICE_LIMIT = 50;

/** So that a column of a spreadsheet, or a list of codes, can be pasted. */
const LINE_BREAKS = ["\n", "\t", ";"];

const YES_OR_NO = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export interface ConditionValueProps {
  field: FilterField;
  condition: Pick<Condition, "operator" | "values">;
  onChange: (values: string[]) => void;
  /** Called at the start if the field has a `choiceSource`. */
  onLoadChoices?: (source: ChoiceSource) => void;
  /** Something is missing or wrong; the text is next to the condition. */
  hasError?: boolean;
  /** Has the focus at the start. */
  isFocused?: boolean;
}

/**
 * The inputs for the values of one condition. The comparison decides which: a
 * text, several of them, both ends of a range, choices, or a length of time.
 *
 * Client Component: loads choices, and keeps what is typed to find one.
 */
export function ConditionValue({
  field,
  condition: { operator, values },
  onChange,
  onLoadChoices,
  hasError = false,
  isFocused = false,
}: ConditionValueProps) {
  const { form, label, choices = [], choiceSource, hasFailed, hint } = field;
  const input = valueInputOf(field, operator);
  const [searched, setSearched] = useState("");
  const isLoading = choiceSource !== undefined && !hasFailed;

  const load = useEffectEvent(() => {
    if (choiceSource) onLoadChoices?.(choiceSource);
  });
  // Another field in the same condition can have other choices.
  useEffect(() => load(), [field.id]);

  const change = (index: number, value: string) =>
    onChange(values.with(index, value));

  const common = { size: "xs", error: hasError, autoFocus: isFocused } as const;

  /** A single text, number, or day. */
  const toInput = (index: number, name: string) => (
    <TextInput
      {...common}
      autoFocus={isFocused && index === 0}
      flex={1}
      miw={form === "days" ? 130 : 0}
      aria-label={name}
      maxLength={MAX_SEARCH_LENGTH}
      inputMode={form === "numbers" ? "decimal" : undefined}
      placeholder={
        form === "days"
          ? "YYYY-MM-DD"
          : operator === "like"
            ? "e.g. QD_B?_*"
            : hint
      }
      value={values[index] ?? ""}
      onChange={(event) => change(index, event.currentTarget.value)}
      rightSection={
        form === "days" ? (
          <PropertyDatePopover
            label={`Pick a date for ${name}`}
            value={dayIn(values[index])}
            onPick={(day) => change(index, day)}
          />
        ) : operator === "like" ? (
          <SearchHelpButton label="How to write a pattern" width={300}>
            <PatternTips />
          </SearchHelpButton>
        ) : undefined
      }
    />
  );

  const unitSelect = (index: number, isPlural: boolean) => (
    <Select
      {...common}
      error={false}
      autoFocus={isFocused && index === 0}
      w={100}
      flex="none"
      aria-label={`${label}: unit of time`}
      data={TIME_UNITS.map((unit) => ({
        value: unit,
        label: isPlural ? `${unit}s` : unit,
      }))}
      allowDeselect={false}
      value={values[index]}
      onChange={(unit) => unit && change(index, unit)}
    />
  );

  switch (input) {
    case "none":
      return null;
    case "one":
      return toInput(0, `${label}: value`);
    case "range":
      return (
        // Two days do not fit beside each other on a phone.
        <Group gap={6} wrap={form === "days" ? "wrap" : "nowrap"} miw={0}>
          {toInput(0, `${label}: from`)}
          <Text size="xs">and</Text>
          {toInput(1, `${label}: to`)}
        </Group>
      );
    case "last":
      return (
        <Group gap={6} wrap="nowrap">
          <TextInput
            {...common}
            w={64}
            inputMode="numeric"
            maxLength={4}
            aria-label={`${label}: how many`}
            value={values[0]}
            onChange={(event) => change(0, event.currentTarget.value)}
          />
          {unitSelect(1, values[0] !== "1")}
        </Group>
      );
    case "unit":
      return unitSelect(0, false);
    case "yesNo":
      return (
        <Select
          {...common}
          w={100}
          aria-label={`${label}: value`}
          data={YES_OR_NO}
          allowDeselect={false}
          value={values[0] ?? null}
          onChange={(value) => value && onChange([value])}
        />
      );
    case "list":
      return (
        <TagsInput
          {...common}
          miw={0}
          aria-label={`${label}: values`}
          placeholder={values.length === 0 ? "One or more" : undefined}
          maxLength={MAX_SEARCH_LENGTH}
          splitChars={LINE_BREAKS}
          value={values}
          onChange={onChange}
        />
      );
    case "choices":
      return (
        <MultiSelect
          {...common}
          miw={0}
          aria-label={`${label}: values`}
          placeholder={
            isLoading
              ? "Loading…"
              : values.length === 0
                ? "One or more"
                : undefined
          }
          error={
            hasFailed
              ? "Could not be loaded. Choose the field again to retry."
              : hasError
          }
          data={[
            ...choices,
            // E.g. the type of an old link that is gone.
            ...values
              .filter((value) => !choices.some((c) => c.value === value))
              .map((value) => ({ value, label: value })),
          ]}
          searchable
          limit={CHOICE_LIMIT}
          nothingFoundMessage="Nothing found"
          selectFirstOptionOnChange={searched !== ""}
          searchValue={searched}
          onSearchChange={setSearched}
          rightSection={isLoading ? <Loader size={14} /> : undefined}
          styles={{ option: { overflowWrap: "anywhere" } }}
          value={values}
          onChange={onChange}
        />
      );
  }
}

const dayIn = (text = "") => {
  const day = parseDateText(text);
  return day.ok ? day.value : null;
};
