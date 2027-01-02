"use client";

import { Button, Group } from "@mantine/core";

import { SettingsFailure } from "./SettingsFailure.client";

export interface SettingsFormFooterProps {
  /** What the button does, e.g. `Create`. */
  action: string;
  sending: boolean;
  /** Nothing to save yet. @default false */
  disabled?: boolean;
  /** It cannot be undone. @default false */
  isDangerous?: boolean;
  failure?: { text: string; code?: string };
  onCancel: () => void;
}

/** End of a form in a dialog: what went wrong, Cancel, and the action. */
export function SettingsFormFooter({
  action,
  sending,
  disabled = false,
  isDangerous = false,
  failure,
  onCancel,
}: SettingsFormFooterProps) {
  return (
    <>
      {/* Why the server refused it. */}
      <SettingsFailure failure={failure} />
      <Group justify="flex-end">
        <Button variant="default" onClick={onCancel} disabled={sending}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={sending}
          disabled={disabled}
          color={isDangerous ? "danger" : undefined}
        >
          {action}
        </Button>
      </Group>
    </>
  );
}
