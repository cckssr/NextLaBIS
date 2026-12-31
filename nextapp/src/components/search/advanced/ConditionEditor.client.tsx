"use client";

import { Select, Text, Tooltip } from "@mantine/core";
import type { ReactNode } from "react";

import { SELECT_ALL_PROPS } from "@/components/shared/selectAllProps";
import {
  comparisonId,
  comparisonLabel,
  comparisonsOf,
  withComparison,
  withField,
} from "@/lib/search/advanced/comparisons";
import type { FieldGroup } from "@/lib/search/advanced/fieldList";
import { comparisonHint } from "@/lib/search/advanced/help";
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
  /** Buttons at the end. */
  actions?: ReactNode;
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
  actions,
  onLoadChoices,
  mistake,
  isFocused = false,
}: ConditionEditorProps) {
  const all = fields.flatMap((group) => group.fields);
  const field = all.find(({ id }) => id === condition.field);
  const codeOf = (id: string) =>
    all.find((f) => f.id === id)?.propertyType?.code;
  const comparisons = field ? comparisonsOf(field, condition) : [];
  const hintOf = (id: string) => {
    const comparison = comparisons.find((c) => comparisonId(c) === id);
    return field && comparison && comparisonHint(field, comparison);
  };

  return (
    <div
      role="group"
      aria-label={`Condition: ${field?.label ?? "new"}`}
      className={classes.condition}
    >
      <div className={classes.inputs} data-off={condition.isOff || undefined}>
        {/* What it is about. Several types can have a property of this name. */}
        <Tooltip
          label={`${field?.label} (${field?.propertyType?.code})`}
          withArrow
          disabled={!field?.propertyType}
        >
          <Select
            {...SELECT_ALL_PROPS}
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
        </Tooltip>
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
              data={comparisons.map((comparison) => ({
                value: comparisonId(comparison),
                label: comparisonLabel(field, comparison),
              }))}
              renderOption={({ option: { value, label } }) => {
                const hint = hintOf(value);
                return (
                  <div>
                    {label}
                    {hint && (
                      <Text size="xs" c="dimmed">
                        {hint}
                      </Text>
                    )}
                  </div>
                );
              }}
              value={comparisonId(condition)}
              onChange={(id) => {
                const next = comparisons.find(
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
        <div className={classes.actions}>{actions}</div>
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
