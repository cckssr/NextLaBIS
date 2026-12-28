"use client";

import { Button, Group, Text } from "@mantine/core";
import Link from "next/link";

import { formatCount } from "@/lib/utils/pluralize";
import classes from "@/components/shared/EntityEdit/EntityEditBar.module.css";

export interface StateSelectionBarProps {
  /** How many old values are selected. */
  count: number;
  /** The form of the entity with these values (`pastValuesHref`). */
  editHref: string;
  onClear: () => void;
}

/**
 * Stays in view while old values are selected, at the place where the page of
 * the entity has
 * [Shared/EntityEdit/EntityEditBar](?path=/docs/shared-entityedit-entityeditbar--docs).
 */
export function StateSelectionBar({
  count,
  editHref,
  onClear,
}: StateSelectionBarProps) {
  return (
    <Group justify="space-between" gap="sm" className={classes.bar}>
      <Text size="sm" c="dimmed" role="status">
        {formatCount(count, "value")} selected
      </Text>
      <Group gap="sm">
        <Button variant="default" onClick={onClear}>
          Clear
        </Button>
        {/* Saves nothing yet. */}
        <Button component={Link} href={editHref} prefetch={false}>
          {count === 1 ? "Edit with this value" : "Edit with these values"}
        </Button>
      </Group>
    </Group>
  );
}
