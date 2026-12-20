"use client";

import { Box, Spoiler, Textarea, useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useTextPropertyField } from "./useTextPropertyField";

export type MultilineVarcharPropertyFieldProps = PropertyFieldProps<string>;

/** Rows of an empty input, so it reads as a text area. */
const MIN_ROWS = 3;

/** Height after which long text collapses on small screens (about 8 lines). */
const COLLAPSED_HEIGHT = 160;

/**
 * Field for `MULTILINE_VARCHAR` properties: plain multi-line text. The input
 * grows with its content, without a row limit or inner scrolling. View mode
 * keeps line breaks and shows the whole text; on small screens (below the
 * `sm` breakpoint) long text collapses behind "Show more".
 *
 * Shows any value as plain text, also HTML from a `Word Processor`
 * property: interpreting markup is the job of a widget, not of this field.
 * Same normalization as VARCHAR, except that line breaks are kept.
 *
 * Parse with `multilineVarcharCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * MULTILINE_VARCHAR.
 */
export function MultilineVarcharPropertyField(
  props: MultilineVarcharPropertyFieldProps,
) {
  const { shellProps, inputProps } = useTextPropertyField(props, {
    multiline: true,
  });
  const theme = useMantineTheme();
  const isSmallScreen = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);

  const text = shellProps.viewValue;
  const formatted =
    text === undefined ? undefined : (
      <Box style={{ whiteSpace: "pre-wrap" }}>{text}</Box>
    );

  return (
    <PropertyFieldShell
      {...shellProps}
      multiline
      viewValue={
        isSmallScreen && formatted ? (
          <Spoiler
            maxHeight={COLLAPSED_HEIGHT}
            showLabel="Show more"
            hideLabel="Show less"
          >
            {formatted}
          </Spoiler>
        ) : (
          formatted
        )
      }
    >
      <Textarea {...inputProps} autosize minRows={MIN_ROWS} />
    </PropertyFieldShell>
  );
}
