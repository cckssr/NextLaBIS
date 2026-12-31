"use client";

import { ActionIcon, Select, Text } from "@mantine/core";
import { IconX } from "@tabler/icons-react";

import {
  comparisonId,
  comparisonLabel,
  comparisonsOf,
  withComparison,
  withField,
} from "@/lib/search/advanced/comparisons";
import type { FieldGroup } from "@/lib/search/advanced/fieldList";
import type { Condition } from "@/lib/search/advanced/queryTree";
import type { ChoiceSource } from "@/lib/search/model";
import classes from "./ConditionEditor.module.css";
import { ConditionValue } from "./ConditionValue.client";

/** Fields shown at once; typing narrows the list. */
const FIELD_LIMIT = 100;

export interface ConditionEditorProps {
  condition: Condition;
  /** What it can be about, in the order of the list. */
  fields: FieldGroup[];
  onChange: (condition: Condition) => void;
  onRemove: () => void;
  onLoadChoices?: (source: ChoiceSource) => void;
  /** What is missing or wrong. */
  mistake?: string;
  /** Has the focus at the start: on the field, or on the value if there is one. */
  isFocused?: boolean;
}

/** One condition of an advanced search: a field, a comparison, and values. */
export function ConditionEditor({
  condition,
  fields,
  onChange,
  onRemove,
  onLoadChoices,
  mistake,
  isFocused = false,
}: ConditionEditorProps) {
  const all = fields.flatMap((group) => group.fields);
  const field = all.find(({ id }) => id === condition.field);
  const codeOf = (id: string) =>
    all.find((f) => f.id === id)?.propertyType?.code;

  return (
    <div
      role="group"
      aria-label={`Condition: ${field?.label ?? "new"}`}
      className={classes.condition}
    >
      <div className={classes.inputs}>
        {/* What it is about. Several types can have a property of this name. */}
        <Select
          className={classes.field}
          size="xs"
          aria-label="Field"
          placeholder="Choose a field"
          searchable
          selectFirstOptionOnChange
          limit={FIELD_LIMIT}
          nothingFoundMessage="Nothing found"
          allowDeselect={false}
          comboboxProps={{ width: 300, position: "bottom-start" }}
          maxDropdownHeight={320}
          data={fields.map(({ group, fields: own }) => ({
            group,
            items: own.map(({ id, label }) => ({ value: id, label })),
          }))}
          renderOption={({ option: { value, label } }) => (
            <div style={{ overflowWrap: "anywhere" }}>
              {label}
              {codeOf(value) && (
                <Text size="xs" c="dimmed">
                  {codeOf(value)}
                </Text>
              )}
            </div>
          )}
          error={!field && mistake !== undefined}
          autoFocus={isFocused && !field}
          value={field?.id ?? null}
          onChange={(id) => {
            const next = all.find((f) => f.id === id);
            if (next) onChange(withField(next, condition));
          }}
        />
        {field && (
          <>
            {/* How it is compared. */}
            <Select
              className={classes.comparison}
              size="xs"
              aria-label="Comparison"
              allowDeselect={false}
              comboboxProps={{ width: "max-content", position: "bottom-start" }}
              maxDropdownHeight={400}
              data={comparisonsOf(field, condition).map((comparison) => ({
                value: comparisonId(comparison),
                label: comparisonLabel(field, comparison),
              }))}
              value={comparisonId(condition)}
              onChange={(id) => {
                const next = comparisonsOf(field, condition).find(
                  (comparison) => comparisonId(comparison) === id,
                );
                if (next) onChange(withComparison(field, condition, next));
              }}
            />
            {/* With what. */}
            <div className={classes.value}>
              <ConditionValue
                field={field}
                condition={condition}
                onChange={(values) => onChange({ ...condition, values })}
                onLoadChoices={onLoadChoices}
                hasError={mistake !== undefined}
                isFocused={isFocused}
              />
            </div>
          </>
        )}
        <ActionIcon
          className={classes.remove}
          variant="subtle"
          color="gray"
          size={30}
          aria-label="Remove condition"
          onClick={onRemove}
        >
          <IconX size={16} aria-hidden />
        </ActionIcon>
      </div>
      {/* What is missing or wrong. */}
      {mistake && (
        <Text size="xs" c="danger" role="alert" mt={2}>
          {mistake}
        </Text>
      )}
    </div>
  );
}
