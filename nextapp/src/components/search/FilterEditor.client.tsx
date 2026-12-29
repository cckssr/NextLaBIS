"use client";

import { Button, Group, MultiSelect, Select, TextInput } from "@mantine/core";
import { useState, type FormEvent } from "react";

import { parseNumberInput } from "@/lib/properties/format/numberFormat";
import {
  parseFilterValue,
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
  /** `null` if nothing was entered. */
  onApply: (value: string | null) => void;
}

/**
 * Inputs for the value of one filter. It is applied with the button or Enter,
 * because each change is a new search on the server.
 *
 * Client Component: keeps what is entered.
 */
export function FilterEditor({ field, value, onApply }: FilterEditorProps) {
  const [parts, setParts] = useState(() => toParts(field, value));
  const [isChecked, setIsChecked] = useState(false);
  const { form, label, choices = [], isMultiple, hint } = field;
  const [first = "", second = ""] = parts;
  const numbers = [first, second].map(toPlainNumber);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (form === "choice") onApply(parts.join(",") || null);
    else if (form === "text") onApply(first.trim() || null);
    else if (form === "days") onApply(toRangeValue(first, second));
    else {
      const [from, to] = numbers;
      if (from === null || to === null) setIsChecked(true);
      else onApply(toRangeValue(from, to));
    }
  }

  const choiceProps = {
    label,
    data: choices,
    searchable: true,
    limit: CHOICE_LIMIT,
    nothingFoundMessage: "Nothing found",
    comboboxProps: COMBOBOX_PROPS,
    flex: 1,
    miw: 0,
    "data-autofocus": true,
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Group gap="xs" wrap="nowrap" align="flex-end">
        {/* One or several of the known values. */}
        {form === "choice" &&
          (isMultiple ? (
            <MultiSelect
              {...choiceProps}
              description="One of them has to match"
              value={parts}
              onChange={setParts}
            />
          ) : (
            <Select
              {...choiceProps}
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
        {(form === "numbers" || form === "days") && (
          <Group
            component="fieldset"
            aria-label={label}
            gap="xs"
            wrap="nowrap"
            align="flex-start"
            p={0}
            m={0}
            bd={0}
            flex={1}
            miw={0}
          >
            {["from", "to"].map((end, index) => (
              <TextInput
                key={end}
                flex={1}
                miw={0}
                type={form === "days" ? "date" : "text"}
                inputMode={form === "numbers" ? "decimal" : undefined}
                label={`${label} ${end}`}
                value={[first, second][index]}
                onChange={(event) =>
                  setParts(
                    index === 0
                      ? [event.currentTarget.value, second]
                      : [first, event.currentTarget.value],
                  )
                }
                error={
                  form === "numbers" && isChecked && numbers[index] === null
                    ? "Enter a number"
                    : undefined
                }
                data-autofocus={index === 0 || undefined}
              />
            ))}
          </Group>
        )}
        {/* Beside the inputs, as the list of choices covers what is below. */}
        <Button type="submit" flex="none">
          Apply
        </Button>
      </Group>
    </form>
  );
}
