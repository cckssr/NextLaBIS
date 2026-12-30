"use client";

import {
  Button,
  Checkbox,
  Group,
  Input,
  Loader,
  MultiSelect,
  Select,
  Text,
  TextInput,
} from "@mantine/core";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";

import type { ChoiceSource } from "@/lib/search/model";
import { parseNumberInput } from "@/lib/properties/format/numberFormat";
import {
  joinExcluded,
  parseFilterValue,
  splitExcluded,
  toRangeValue,
  type FilterField,
} from "@/lib/search/searchFilters";
import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";

/** Choices shown at once; typing narrows the list. */
const CHOICE_LIMIT = 50;

/** Inside the popover: a click in a list elsewhere would close it. */
const COMBOBOX_PROPS = { withinPortal: false };

/** What the inputs start with: the choices, both ends of a range, or the text. */
function toParts(field: FilterField, value: string): string[] {
  const condition = parseFilterValue(field, value);
  switch (condition?.form) {
    case "choice":
      return condition.values;
    case "text":
      return [condition.text];
    case "numbers":
    case "days": {
      const { from, to } = condition.range;
      return [String(from ?? ""), String(to ?? "")];
    }
    default:
      return [];
  }
}

/** The number as the address has it, `null` if it is none. */
function toPlainNumber(text: string): string | null {
  const parsed = parseNumberInput(text);
  return parsed.ok ? String(parsed.value ?? "") : null;
}

export interface FilterEditorProps {
  field: FilterField;
  /** As in `SearchFilter`; empty for a new filter. */
  value: string;
  /** Called at the start if the field has a `choiceSource`. */
  onLoadChoices?: (source: ChoiceSource) => void;
  /** `null` if nothing was entered. */
  onApply: (value: string | null) => void;
}

/**
 * Inputs for the value of one filter. It is applied with the button or Enter,
 * because each change is a new search on the server.
 *
 * Client Component: keeps what is entered.
 */
export function FilterEditor({
  field,
  value,
  onLoadChoices,
  onApply,
}: FilterEditorProps) {
  const { isExcluded: wasExcluded, value: ownValue } = splitExcluded(value);
  const [parts, setParts] = useState(() => toParts(field, ownValue));
  const [isExcluded, setIsExcluded] = useState(wasExcluded);
  /** Typed to narrow the list of choices. */
  const [searched, setSearched] = useState("");
  /** What is wrong with each end of a range. */
  const [errors, setErrors] = useState<(string | null)[]>([]);
  const { form, label, choices = [], isMultiple, hint } = field;
  const [first = "", second = ""] = parts;

  const { choiceSource, hasFailed } = field;
  const isLoading = choiceSource !== undefined && !hasFailed;
  const load = useEffectEvent(() => {
    if (choiceSource) onLoadChoices?.(choiceSource);
  });
  useEffect(() => load(), []);

  function changeEnd(index: number, input: string) {
    setErrors([]);
    setParts(index === 0 ? [input, second] : [first, input]);
  }

  const apply = (next: string | null) =>
    onApply(next && joinExcluded(isExcluded, next));

  /** Applies a range if both ends make sense. */
  function applyRange(event: FormEvent<HTMLFormElement>) {
    const inputs = [...event.currentTarget.querySelectorAll("input")];
    const ends = [first, second].map((end, index) =>
      form === "numbers"
        ? toPlainNumber(end)
        : // An unfinished date looks like an empty one.
          inputs[index]?.validity.badInput
          ? null
          : end,
    );
    const [from, to] = ends;
    if (from === null || to === null) {
      const error = form === "numbers" ? "Enter a number" : "Enter a full date";
      setErrors(ends.map((end) => (end === null ? error : null)));
      return;
    }
    const range = toRangeValue(from, to);
    if (range !== null && !parseFilterValue(field, range))
      setErrors([null, form === "numbers" ? "Less than from" : "Before from"]);
    else apply(range);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form === "choice") apply(parts.join(",") || null);
    else if (form === "text") apply(first.trim() || null);
    else applyRange(event);
  }

  const choiceProps = {
    label,
    data: choices,
    searchable: true,
    limit: CHOICE_LIMIT,
    nothingFoundMessage: "Nothing found",
    comboboxProps: COMBOBOX_PROPS,
    // Enter takes the first one that fits what was typed.
    selectFirstOptionOnChange: true,
    flex: 1,
    miw: 0,
    // The end of a path says which place it is.
    styles: { option: { overflowWrap: "anywhere" } } as const,
    "data-autofocus": true,
  };

  const isRange = form === "numbers" || form === "days";

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Of both ends: a long label beside another one would wrap. */}
      {isRange && <Input.Label labelElement="div">{label}</Input.Label>}
      <Group
        gap="xs"
        wrap="nowrap"
        // Errors of a range are below the inputs, other labels above them.
        align={isRange ? "flex-start" : "flex-end"}
      >
        {/* One or several of the known values. */}
        {form === "choice" &&
          (isMultiple ? (
            <MultiSelect
              {...choiceProps}
              description={
                isExcluded
                  ? "None of them may match"
                  : "One of them has to match"
              }
              // Without a text, Enter applies the filter.
              selectFirstOptionOnChange={searched !== ""}
              searchValue={searched}
              onSearchChange={setSearched}
              value={parts}
              onChange={setParts}
            />
          ) : (
            <Select
              {...choiceProps}
              // Starts again with all choices, and with the focus.
              key={isLoading ? "loading" : "loaded"}
              autoFocus={!isLoading}
              disabled={isLoading}
              placeholder={isLoading ? "Loading…" : undefined}
              rightSection={isLoading ? <Loader size={16} /> : undefined}
              error={
                hasFailed && "Could not be loaded. Open it again to retry."
              }
              value={first || null}
              onChange={(choice) => setParts(choice === null ? [] : [choice])}
            />
          ))}
        {/* A part of the value. */}
        {form === "text" && (
          <TextInput
            flex={1}
            label={label}
            description={hint ?? "Any part of the text"}
            maxLength={MAX_SEARCH_LENGTH}
            value={first}
            onChange={(event) => setParts([event.currentTarget.value])}
            data-autofocus
          />
        )}
        {/* Both ends of a range, each optional. */}
        {isRange && (
          <Group
            component="fieldset"
            aria-label={label}
            gap="xs"
            align="flex-start"
            p={0}
            m={0}
            bd={0}
            flex={1}
            miw={0}
          >
            {["from", "to"].map((end, index) => (
              <Group
                key={end}
                gap="xs"
                wrap="nowrap"
                align="flex-start"
                flex={1}
                // Enough for a whole date; on phones the end is in a second row.
                miw={form === "days" ? 132 + index * 24 : 0}
              >
                {/* As high as an input, so that it is in the middle. */}
                {index > 0 && (
                  <Text size="sm" c="dimmed" lh="2.25rem">
                    to
                  </Text>
                )}
                <TextInput
                  flex={1}
                  miw={0}
                  type={form === "days" ? "date" : "text"}
                  inputMode={form === "numbers" ? "decimal" : undefined}
                  aria-label={`${label} ${end}`}
                  value={[first, second][index]}
                  onChange={(event) =>
                    changeEnd(index, event.currentTarget.value)
                  }
                  error={errors[index]}
                  data-autofocus={index === 0 || undefined}
                />
              </Group>
            ))}
          </Group>
        )}
        {/* Beside the inputs, as the list of choices covers what is below. */}
        <Button type="submit" flex="none">
          Apply
        </Button>
      </Group>
      {/* The opposite of the filter. */}
      {field.canExclude && (
        <Checkbox
          mt="sm"
          size="xs"
          label="Exclude"
          description="Finds everything else, also what has no value"
          checked={isExcluded}
          onChange={(event) => setIsExcluded(event.currentTarget.checked)}
        />
      )}
    </form>
  );
}
