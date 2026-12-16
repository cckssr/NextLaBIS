"use client";

import {
  ActionIcon,
  Checkbox,
  Group,
  Input,
  Stack,
  Tooltip,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";

import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { useBooleanPropertyField } from "./useBooleanPropertyField";

export type BooleanCheckboxPropertyFieldProps = PropertyFieldProps<boolean>;

/**
 * Field for `BOOLEAN` properties, variant A: a checkbox with a third,
 * indeterminate state for "unset", and a clear button.
 *
 * Checked = Yes, empty = No, outlined dash = unset. The state is also
 * written next to the box ("Yes" / "No" / "Not set"), because an empty box
 * alone reads as "unset" to most people. A click toggles Yes ⇄ No (from
 * unset to Yes); only the clear button (or Delete / Backspace) returns to
 * unset. View mode shows "Yes" / "No" / dash, never a disabled checkbox.
 *
 * Under evaluation against `BooleanChipPropertyField` ([#214](https://github.com/cckssr/NextLaBIS/issues/214)).
 */
export function BooleanCheckboxPropertyField(
  props: BooleanCheckboxPropertyFieldProps,
) {
  const field = useBooleanPropertyField(props);
  const unset = props.value === null;

  return (
    <PropertyFieldShell {...field.shellProps}>
      <Stack gap={4}>
        <Group gap={6} wrap="nowrap" mih={36}>
          <Checkbox
            {...field.inputProps}
            label={field.stateText}
            // Outline for unset, so the dash does not read as a selection.
            variant={unset ? "outline" : "filled"}
            error={Boolean(field.shownError)}
            styles={{
              label: {
                whiteSpace: "nowrap",
                color: unset ? "var(--mantine-color-dimmed)" : undefined,
              },
            }}
          />
          {field.canClear && (
            <Tooltip label="Clear (Delete)" withArrow openDelay={400}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                radius="xl"
                aria-label={`Clear ${props.label}`}
                onClick={field.clear}
              >
                <IconX size={14} aria-hidden />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
        {field.shownError ? (
          <Input.Error id={field.ids.error}>{field.shownError}</Input.Error>
        ) : (
          field.hint && (
            <Input.Description id={field.ids.hint}>
              {field.hint}
            </Input.Description>
          )
        )}
      </Stack>
    </PropertyFieldShell>
  );
}
