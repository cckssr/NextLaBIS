"use client";

import { Box, Code, Spoiler, Textarea, useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useMemo } from "react";

import { validateXml } from "../../../lib/properties/codecs/xmlCodecs";
import { scanXml } from "../../../lib/properties/codecs/xmlSyntax";
import { PropertyCopyButton } from "../base/PropertyCopyButton.client";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useDraftPropertyField } from "../base/useDraftPropertyField";
import classes from "./XmlPropertyField.module.css";

export type XmlPropertyFieldProps = PropertyFieldProps<string>;

/** Rows of an empty input, as for MULTILINE_VARCHAR. */
const MIN_ROWS = 3;

/** Height after which long XML collapses on small screens (about 8 lines). */
const COLLAPSED_HEIGHT = 160;

/**
 * Longer sources are shown without colors: one element per token would
 * make very large values (e.g. spreadsheet data) slow to render.
 */
const MAX_HIGHLIGHTED_LENGTH = 100_000;

const COPY_LABEL = "Copy XML";

/**
 * The XML source with syntax colors; the text itself is unchanged. A copy
 * button in the top-right corner copies the whole source.
 */
function XmlSource({ text }: { text: string }) {
  const tokens = useMemo(
    () => (text.length > MAX_HIGHLIGHTED_LENGTH ? null : scanXml(text).tokens),
    [text],
  );
  return (
    <Box pos="relative">
      {/* The source with syntax colours. */}
      <Code block pr={40} className={classes.code} data-xml-source>
        {tokens
          ? tokens.map((token, index) =>
              token.type === "text" ? (
                token.text
              ) : (
                <span key={index} className={classes[token.type]}>
                  {token.text}
                </span>
              ),
            )
          : text}
      </Code>
      {/* Copy button in the corner of the code block. */}
      <Box pos="absolute" top={8} right={6}>
        <PropertyCopyButton value={text} label={COPY_LABEL} />
      </Box>
    </Box>
  );
}

/**
 * Field for `XML` properties: the raw XML source. View mode shows it with
 * syntax colors (own scanner, no dependency), wrapped to the column width;
 * on small screens long sources collapse behind "Show more", as with
 * MULTILINE_VARCHAR. Edit mode is a monospace text area that grows with its
 * content and checks well-formedness while typing (decision 28). In both
 * modes a copy button in the top-right corner copies the whole text (in
 * edit mode the current input).
 *
 * The value is stored exactly as typed or as stored: no trimming, no
 * reformatting. Interpreting XML (e.g. the `Spreadsheet` widget) is the job
 * of a widget, not of this field (decision 29).
 *
 * Parse with `xmlCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section XML.
 */
export function XmlPropertyField(props: XmlPropertyFieldProps) {
  const { shellProps, inputProps } = useDraftPropertyField(props, {
    parse(text) {
      if (text.trim() === "") return { ok: true, value: null };
      const error = validateXml(text);
      return error ? { ok: false, error } : { ok: true, value: text };
    },
    format: (value) => value,
    display: (value) => <XmlSource text={value} />,
    placeholder: () => "",
  });
  const theme = useMantineTheme();
  const isSmallScreen = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);

  const { viewValue } = shellProps;
  // An invalid stored value arrives as text; it is shown with colors too.
  const source =
    typeof viewValue === "string" ? <XmlSource text={viewValue} /> : viewValue;

  return (
    <PropertyFieldShell
      {...shellProps}
      multiline
      viewValue={
        isSmallScreen && source ? (
          <Spoiler
            maxHeight={COLLAPSED_HEIGHT}
            showLabel="Show more"
            hideLabel="Show less"
          >
            {source}
          </Spoiler>
        ) : (
          source
        )
      }
    >
      {/* Text area with a copy button in its corner. */}
      <Textarea
        {...inputProps}
        placeholder={props.placeholder}
        autosize
        minRows={MIN_ROWS}
        classNames={{ input: classes.input }}
        rightSection={
          <PropertyCopyButton value={inputProps.value} label={COPY_LABEL} />
        }
        rightSectionPointerEvents="all"
        rightSectionProps={{ className: classes.copySection }}
      />
    </PropertyFieldShell>
  );
}
