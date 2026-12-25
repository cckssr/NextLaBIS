"use client";

import { Button, Group, Text } from "@mantine/core";

export interface PropertyChangeNoteProps {
  /** Label of the property, for screen readers. */
  label: string;
  /** The value in openBIS as text, `null` when unset. */
  storedText: string | null;
  /** Someone else changed the value in openBIS while it was edited. */
  conflict?: boolean;
  /** Puts the value in openBIS back into the field. */
  onUseStored: () => void;
}

/**
 * Below a changed field: the value in openBIS, with a button to go back to
 * it. After a conflict it says that the value there has changed as well.
 */
export function PropertyChangeNote({
  label,
  storedText,
  conflict = false,
  onUseStored,
}: PropertyChangeNoteProps) {
  return (
    <Group
      gap="xs"
      mt={4}
      align={conflict ? "flex-start" : "center"}
      wrap={conflict ? "wrap" : "nowrap"}
    >
      {/* The value in openBIS. */}
      <Text
        size="xs"
        c={conflict ? "warning" : "dimmed"}
        lineClamp={conflict ? 3 : 1}
        style={{ overflowWrap: "anywhere" }}
      >
        {conflict ? "Changed in openBIS since: " : "Was: "}
        <b>{storedText ?? (conflict ? "not set" : "empty")}</b>
      </Text>
      {/* Puts it back into the field. */}
      <Button
        size="compact-xs"
        // A long value is cut off, never the button.
        flex="none"
        variant={conflict ? "default" : "outline"}
        // Tab leads from field to field; the shown value can be typed as well.
        tabIndex={conflict ? undefined : -1}
        aria-label={
          conflict ? `Use the openBIS value for ${label}` : `Reset ${label}`
        }
        onClick={onUseStored}
      >
        {conflict ? "Use this value" : "Reset"}
      </Button>
    </Group>
  );
}
