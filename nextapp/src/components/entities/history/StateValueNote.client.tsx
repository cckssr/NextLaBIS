"use client";

import { Button, Chip, Group, Text } from "@mantine/core";
import { useId, useState } from "react";

import type { StateDifference } from "@/lib/history/model";
import { TextDiffView } from "./TextDiffView.client";

export interface StateValueNoteProps {
  /** Label of the property, for screen readers. */
  label: string;
  difference: StateDifference;
  /** The value of today as text, `null` when unset. */
  todayText: string | null;
  /** Whether the user wants the old value back. */
  selected?: boolean;
  /** Without it, the old value cannot be used. */
  onSelect?: (selected: boolean) => void;
}

const OPAQUE_TEXT = {
  formatting: "other formatting",
  spreadsheet: "another table",
};

/**
 * Below a field with an earlier value: the value of today, in the same form as
 * [Properties/Form/PropertyChangeNote](?path=/docs/properties-form-propertychangenote--docs).
 * Of a long text, it opens the words that are different.
 */
export function StateValueNote({
  label,
  difference,
  todayText,
  selected = false,
  onSelect,
}: StateValueNoteProps) {
  const diffId = useId();
  const [isOpen, setOpen] = useState(false);
  // Without a text today, or then, there is nothing to compare.
  const diff =
    difference.type === "text" &&
    new Set(difference.diff.excerpt.map(({ kind }) => kind)).size > 1
      ? difference.diff
      : null;
  const today =
    difference.type === "opaque"
      ? OPAQUE_TEXT[difference.reason]
      : diff
        ? "changed"
        : (todayText ?? "empty");

  return (
    <div>
      {/* "changed" is short: next to it, a button moves down instead. */}
      <Group gap={6} mt={4} wrap={diff ? "wrap" : "nowrap"}>
        {/* The value of today. */}
        <Text
          size="xs"
          c="dimmed"
          lineClamp={1}
          style={{ overflowWrap: "anywhere" }}
        >
          {"Today: "}
          <b>{today}</b>
        </Text>
        {/* What is different in a long text. */}
        {diff && (
          <Button
            size="compact-xs"
            flex="none"
            variant="default"
            aria-label={`${isOpen ? "Hide" : "Compare"} ${label}`}
            aria-expanded={isOpen}
            aria-controls={diffId}
            onClick={() => setOpen(!isOpen)}
          >
            {isOpen ? "Hide" : "Compare"}
          </Button>
        )}
        {/* Selects the old value, to edit the entity with it. */}
        {onSelect && (
          <Chip
            size="xs"
            variant="outline"
            // A long value is cut off, never the button.
            flex="none"
            checked={selected}
            onChange={onSelect}
            aria-label={`Use this value for ${label}`}
          >
            Use this value
          </Chip>
        )}
      </Group>
      {diff && (
        <div id={diffId} hidden={!isOpen}>
          {isOpen && <TextDiffView diff={diff} />}
        </div>
      )}
    </div>
  );
}
