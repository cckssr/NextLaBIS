import {
  Box,
  Group,
  Input,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import type { ReactNode } from "react";

import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";
import classes from "./PropertyFieldShell.module.css";
import type { PropertyFieldMode } from "./PropertyFieldProps";
import { PropertyDescription } from "./PropertyDescription.client";
import { propertyFieldIds } from "./propertyFieldIds";

/** Height of a Mantine `sm` input; read-only values keep it in edit mode. */
const INPUT_HEIGHT = 36;

/** Height of one line of `sm` text. */
const TEXT_LINE_HEIGHT =
  "calc(var(--mantine-font-size-sm) * var(--mantine-line-height-sm))";

export interface PropertyFieldShellProps {
  /** Id of the input the label points to; other ids derive from it. */
  inputId: string;
  label: string;
  /** Hides the label, and with it the description, from view. */
  labelHidden?: boolean;
  /** Help text from the property type, shown in a tooltip. */
  description?: string;
  /** Shows the required marker (edit mode only). */
  mandatory?: boolean;
  mode: PropertyFieldMode;
  /** In edit mode, shows `viewValue` instead of the input. */
  readOnly?: boolean;
  /** Completes "Not editable: …" at the lock icon. */
  readOnlyReason?: string;
  /** The value is unset; view and read-only show a placeholder dash. */
  isEmpty: boolean;
  /** Formatted value for view mode and read-only edit mode. */
  viewValue?: ReactNode;
  /**
   * The value can span several lines: the lock icon stays next to its first
   * line of text (also inside a code block) instead of the vertical middle,
   * and read-only edit mode centers the first line in the input height.
   */
  multiline?: boolean;
  /**
   * Error below the value in view and read-only mode. In edit mode the input
   * shows the error itself (see `propertyInputProps`).
   */
  error?: ReactNode;
  /**
   * Text the copy button puts on the clipboard in view and read-only mode:
   * the stored value, not the formatted one (decision 31). Omit it, or pass
   * an empty string, for no button.
   */
  copyText?: string;
  /** The same value with its formatting, for programs that can take it. */
  copyHtml?: string;
  /**
   * For an input that a `<label>` cannot focus, i.e. one that is not a form
   * control.
   */
  onLabelClick?: () => void;
  /**
   * The input, rendered in edit mode unless `readOnly`. Spread
   * `propertyInputProps(inputId, …)` onto it; it renders hint and error.
   */
  children?: ReactNode;
}

/**
 * Frame shared by every property field: label with required marker and
 * description tooltip on top, then the input (edit) or the formatted value
 * (view, read-only) with its error. It has no state, so it renders in Server
 * and Client Components alike.
 *
 * The label always sits above the value, never floating inside the input,
 * so view and edit mode share the same layout. Labels wrap instead of
 * truncating, because users put units in labels.
 */
export function PropertyFieldShell({
  inputId,
  label,
  labelHidden = false,
  description,
  mandatory = false,
  mode,
  readOnly = false,
  readOnlyReason,
  isEmpty,
  viewValue,
  multiline = false,
  error,
  copyText,
  copyHtml,
  onLabelClick,
  children,
}: PropertyFieldShellProps) {
  const ids = propertyFieldIds(inputId);
  const isEditing = mode === "edit" && !readOnly;
  const lockText = readOnlyReason
    ? `Not editable: ${readOnlyReason}`
    : "Not editable";

  return (
    <Box
      className={classes.root}
      data-mode={mode}
      data-readonly={readOnly || undefined}
      role={isEditing ? undefined : "group"}
      aria-labelledby={isEditing ? undefined : ids.label}
    >
      {labelHidden ? (
        <VisuallyHidden
          id={ids.label}
          {...(isEditing && { component: "label", htmlFor: inputId })}
        >
          {label}
        </VisuallyHidden>
      ) : (
        <>
          {/* Label, and an info icon with the description. */}
          <div
            className={classes.label}
            data-with-info={Boolean(description) || undefined}
          >
            <Input.Label
              id={ids.label}
              htmlFor={isEditing ? inputId : undefined}
              labelElement={isEditing ? "label" : "div"}
              required={mode === "edit" && mandatory}
              display="inline"
              onClick={isEditing ? onLabelClick : undefined}
            >
              {label}
            </Input.Label>
            {description && (
              <PropertyDescription
                label={label}
                description={description}
                inputId={isEditing ? inputId : undefined}
              />
            )}
          </div>
        </>
      )}

      {/* The input, or the value as text. */}
      <Stack gap={4} miw={0}>
        {isEditing ? (
          children
        ) : (
          <Group
            gap="xs"
            wrap="nowrap"
            align={multiline ? "baseline" : "center"}
            mih={mode === "edit" ? INPUT_HEIGHT : undefined}
            py={
              multiline && mode === "edit"
                ? `calc((${INPUT_HEIGHT}px - ${TEXT_LINE_HEIGHT}) / 2)`
                : undefined
            }
          >
            {/* Value, or a dash. */}
            {isEmpty ? (
              <>
                <Text size="sm" c="dimmed" aria-hidden>
                  —
                </Text>
                <VisuallyHidden>Not set</VisuallyHidden>
              </>
            ) : (
              <Text component="div" size="sm" miw={0} className={classes.value}>
                {viewValue}
              </Text>
            )}
            {/* Lock that says why the property cannot be edited. */}
            {mode === "edit" && readOnly && (
              <Tooltip
                label={lockText}
                multiline
                maw={280}
                withArrow
                events={{ hover: true, focus: true, touch: true }}
              >
                <UnstyledButton c="dimmed" className={classes.lock}>
                  <IconLock size={14} aria-hidden />
                  <VisuallyHidden>{lockText}</VisuallyHidden>
                </UnstyledButton>
              </Tooltip>
            )}
            {/* Copy button for the stored value. */}
            {!isEmpty && copyText && (
              // Next to the first line, also for values that wrap (OBJECT).
              // Read-only single-line values stay centered in the input height.
              <Box
                className={classes.copy}
                lh={0}
                h={multiline || mode === "view" ? TEXT_LINE_HEIGHT : undefined}
                style={
                  multiline || mode === "view"
                    ? { alignSelf: "flex-start" }
                    : undefined
                }
              >
                <CopyTextButton
                  value={copyText}
                  html={copyHtml}
                  label={`Copy ${label}`}
                />
              </Box>
            )}
          </Group>
        )}

        {/* Edit mode shows the error at the input itself. */}
        {!isEditing && error && (
          <Input.Error id={ids.error}>{error}</Input.Error>
        )}
      </Stack>
    </Box>
  );
}
