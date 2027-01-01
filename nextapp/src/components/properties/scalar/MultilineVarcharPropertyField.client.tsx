"use client";

import { Box, Textarea } from "@mantine/core";

import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { SmallScreenSpoiler } from "../base/SmallScreenSpoiler.client";
import { useTextPropertyField } from "./useTextPropertyField";

export type MultilineVarcharPropertyFieldProps = PropertyFieldProps<string>;

/** Rows of an empty input, so it reads as a text area. */
const MIN_ROWS = 3;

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
        formatted && (
          <SmallScreenSpoiler label={props.label}>
            {formatted}
          </SmallScreenSpoiler>
        )
      }
    >
      <Textarea {...inputProps} autosize minRows={MIN_ROWS} />
    </PropertyFieldShell>
  );
}
