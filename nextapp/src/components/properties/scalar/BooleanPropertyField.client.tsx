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

import { BOOLEAN_LABELS } from "@/lib/properties/codecs/booleanCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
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
 * - No: plain chip, as wide as the Yes and Not set chips, so the layout does not jump
 *   while toggling.
 * - Unset: hollow chip with a dashed border, "Not set".
 *
 * A click toggles Yes ⇄ No (from unset to Yes); the × (or Delete /
 * Backspace) switches back to hollow. Underneath it is a native checkbox
 * (checked = Yes, indeterminate = unset, announced as "mixed"). View mode
 * shows "Yes" / "No" / dash, never a disabled control.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * BOOLEAN.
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
          {/* The chip: Yes, No, or Not set. */}
          <Chip
            {...inputProps}
            onChange={field.toggle}
            variant="light"
            color="teal"
            aria-keyshortcuts={field.canClear ? "Delete" : undefined}
            // The check mark is part of the label, see `ChipLabel`.
            icon={null}
            styles={{
              label: {
                // Same padding in every state, so all three chips are equally wide.
                paddingInlineStart: "var(--chip-checked-padding)",
                paddingInlineEnd: CLEAR_SLOT,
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
          {/* Clears the value, inside the chip. */}
          {field.canClear && (
            <Tooltip label="Clear (Delete)" withArrow openDelay={400}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="xs"
                radius="xl"
                aria-label={`Clear ${props.label}`}
                // The keyboard has Delete, as in the other inputs.
                tabIndex={-1}
                onClick={field.clear}
                pos="absolute"
                right={5}
              >
                <IconX size={12} aria-hidden />
              </ActionIcon>
            </Tooltip>
          )}
        </Box>
        {/* Error, else the hint. */}
        {field.shownError ? (
          <Input.Error id={field.ids.error}>{field.shownError}</Input.Error>
        ) : (
          field.shownHint && (
            <Input.Description id={field.ids.hint}>
              {field.shownHint}
            </Input.Description>
          )
        )}
      </Stack>
    </PropertyFieldShell>
  );
}

/**
 * Chip text. Yes (with check mark), No and Not set sit in the same grid cell,
 * the inactive ones hidden, so all chips take the width of the widest one in
 * any font. Hidden text is not part of the accessible name.
 */
function ChipLabel({ value }: { value: boolean | null }) {
  const hidden = { visibility: "hidden" } as const;
  const cell = (active: boolean) => ({
    gridArea: "1 / 1",
    ...(active ? {} : hidden),
  });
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
        style={cell(value === true)}
      >
        <IconCheck size={12} stroke={3} aria-hidden />
        {BOOLEAN_LABELS.true}
      </Group>
      <Box component="span" style={cell(value === false)}>
        {BOOLEAN_LABELS.false}
      </Box>
      <Box
        component="span"
        style={{
          ...cell(value === null),
          // No clear button here: re-center within the asymmetric padding.
          transform: `translateX(calc((${CLEAR_SLOT}px - var(--chip-checked-padding)) / 2))`,
        }}
      >
        {BOOLEAN_LABELS.unset}
      </Box>
    </Box>
  );
}
