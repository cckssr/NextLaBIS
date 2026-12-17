"use client";

import {
  ActionIcon,
  Box,
  Chip,
  Group,
  Input,
  Stack,
  Tooltip,
} from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { useEffect } from "react";

import { BOOLEAN_LABELS } from "../../lib/properties/booleanCodecs";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { useBooleanPropertyField } from "./useBooleanPropertyField";

export type BooleanPropertyFieldProps = PropertyFieldProps<boolean>;

/** Room for the clear button inside the chip, right of the text. */
const CLEAR_SLOT = 26;

/**
 * Field for `BOOLEAN` properties ([#214](https://github.com/cckssr/NextLaBIS/issues/214)):
 * one chip that names its state, with a small clear button inside on the
 * right.
 *
 * - Yes: tinted chip with a check mark.
 * - No: plain chip, as wide as the Yes chip, so the layout does not jump
 *   while toggling.
 * - Unset: hollow chip with a dashed border, "Not set".
 *
 * A click toggles Yes ⇄ No (from unset to Yes); the × (or Delete /
 * Backspace) switches back to hollow. Underneath it is a native checkbox
 * (checked = Yes, indeterminate = unset, announced as "mixed"). View mode
 * shows "Yes" / "No" / dash, never a disabled control.
 */
export function BooleanPropertyField(props: BooleanPropertyFieldProps) {
  const field = useBooleanPropertyField(props);
  const { indeterminate, ...inputProps } = field.inputProps;
  const { inputRef } = field;
  const { value } = props;
  const invalid = Boolean(field.shownError);

  // Chip does not support `indeterminate`; set the DOM property for "mixed".
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate, inputRef]);

  return (
    <PropertyFieldShell {...field.shellProps}>
      <Stack gap={4} align="flex-start">
        <Box
          pos="relative"
          display="inline-flex"
          mih={36}
          style={{ alignItems: "center" }}
        >
          <Chip
            {...inputProps}
            onChange={field.toggle}
            variant="light"
            color="teal"
            // The check mark is part of the label, see `ChipLabel`.
            icon={null}
            styles={{
              label: {
                paddingInlineStart:
                  value === null ? undefined : "var(--chip-checked-padding)",
                paddingInlineEnd: field.canClear ? CLEAR_SLOT : undefined,
                ...(value === null && {
                  border: "1px dashed var(--mantine-color-default-border)",
                  backgroundColor: "transparent",
                  color: "var(--mantine-color-dimmed)",
                }),
                ...(invalid && { borderColor: "var(--mantine-color-error)" }),
              },
            }}
          >
            <ChipLabel value={value} />
          </Chip>
          {field.canClear && (
            <Tooltip label="Clear (Delete)" withArrow openDelay={400}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="xs"
                radius="xl"
                aria-label={`Clear ${props.label}`}
                onClick={field.clear}
                pos="absolute"
                right={5}
              >
                <IconX size={12} aria-hidden />
              </ActionIcon>
            </Tooltip>
          )}
        </Box>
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

/**
 * Chip text. Yes (with check mark) and No sit in the same grid cell, the
 * inactive one hidden, so both chips take the width of the wider one in any
 * font. Hidden text is not part of the accessible name.
 */
function ChipLabel({ value }: { value: boolean | null }) {
  if (value === null) return BOOLEAN_LABELS.unset;
  const hidden = { visibility: "hidden" } as const;
  return (
    <Box
      component="span"
      display="inline-grid"
      style={{ justifyItems: "center", verticalAlign: "middle" }}
    >
      <Group
        component="span"
        gap={6}
        wrap="nowrap"
        style={{ gridArea: "1 / 1", ...(value ? {} : hidden) }}
      >
        <IconCheck size={12} stroke={3} aria-hidden />
        {BOOLEAN_LABELS.true}
      </Group>
      <Box
        component="span"
        style={{ gridArea: "1 / 1", ...(value ? hidden : {}) }}
      >
        {BOOLEAN_LABELS.false}
      </Box>
    </Box>
  );
}
