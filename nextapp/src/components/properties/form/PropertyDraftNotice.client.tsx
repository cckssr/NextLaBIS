"use client";

import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";

import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import type { UnrestorableChange } from "@/lib/properties/form/propertyDraft";

export interface PropertyDraftNoticeProps {
  /** When the draft was written, epoch ms. */
  savedAt: number;
  /** Labels of the properties that can be restored. */
  restorable: readonly string[];
  /** Labels of those whose value in openBIS changed since. */
  conflicts: readonly string[];
  dropped: readonly UnrestorableChange[];
  onRestore: () => void;
  onDiscard: () => void;
}

/** Changes that cannot go back into the form, as text to copy. */
export function UnrestorableChanges({
  changes,
}: {
  changes: readonly UnrestorableChange[];
}) {
  return (
    <div>
      <Text size="sm">
        Cannot be restored, because the property can no longer be edited here:
      </Text>
      {changes.map(({ label, text }) => (
        <Text
          key={label}
          size="sm"
          mah={120}
          // Scrolls when long, also with the keyboard.
          tabIndex={0}
          style={{
            overflow: "auto",
            overflowWrap: "anywhere",
            whiteSpace: "pre-wrap",
          }}
        >
          <b>{label}:</b> {text}
        </Text>
      ))}
    </div>
  );
}

/**
 * Offers unsaved changes of an earlier visit, kept in this browser. The user
 * decides once for the whole draft; conflicts are then shown at their field.
 */
export function PropertyDraftNotice({
  savedAt,
  restorable,
  conflicts,
  dropped,
  onRestore,
  onDiscard,
}: PropertyDraftNoticeProps) {
  const locale = useDisplayLocale();
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(savedAt);

  return (
    <Alert color="warning" icon={<IconHistory aria-hidden />} p="sm">
      <Stack gap={4}>
        {/* When the changes were made, and the decision about them. */}
        <Group justify="space-between" gap="sm">
          <Text size="sm" fw={600}>
            {`Unsaved changes from ${date}`}
          </Text>
          <Group gap="xs">
            {restorable.length > 0 && (
              <Button size="xs" onClick={onRestore}>
                Restore
              </Button>
            )}
            <Button size="xs" variant="default" onClick={onDiscard}>
              Discard changes
            </Button>
          </Group>
        </Group>
        {/* Fields that Restore fills in again. */}
        {restorable.length > 0 && (
          <Text size="sm" style={{ overflowWrap: "anywhere" }}>
            {restorable.join(", ")}
          </Text>
        )}
        {/* Of these, fields that someone else has changed since. */}
        {conflicts.length > 0 && (
          <Text size="sm" style={{ overflowWrap: "anywhere" }}>
            Changed in openBIS since then: {conflicts.join(", ")}. You can
            compare both values after restoring.
          </Text>
        )}
        {/* Changes that would be lost, with their text to copy. */}
        {dropped.length > 0 && <UnrestorableChanges changes={dropped} />}
      </Stack>
    </Alert>
  );
}
