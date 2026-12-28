"use client";

import { Button, Group, Text } from "@mantine/core";
import Link from "next/link";
import { useId, useState } from "react";

import type { StateDifference } from "@/lib/history/model";
import { TextDiffView } from "./TextDiffView.client";

export interface StateValueNoteProps {
  /** Label of the property, for screen readers. */
  label: string;
  difference: StateDifference;
  /** The value of today as text, `null` when unset. */
  todayText: string | null;
  /** Opens the form with the old value (`pastValueHref`). */
  useHref?: string;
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
  useHref,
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
      <Group gap="xs" mt={4} wrap="nowrap">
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
        {/* Takes the old value over. */}
        {useHref && (
          <Button
            component={Link}
            href={useHref}
            prefetch={false}
            size="compact-xs"
            // A long value is cut off, never the button.
            flex="none"
            variant="outline"
            aria-label={`Use this value for ${label}`}
          >
            Use this value
          </Button>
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
