"use client";

import { Box, Textarea, UnstyledButton } from "@mantine/core";
import { useLayoutEffect, useRef, type ReactNode } from "react";

import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import { normalizeTextInput } from "@/lib/properties/codecs/textCodecs";
import {
  formatTimestamp,
  parseTimestampText,
} from "@/lib/properties/format/dateTime";
import { decimalSeparator } from "@/lib/properties/format/displayLocale";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import {
  parseLineList,
  parseNumberList,
  type ListTextResult,
  type TextRange,
} from "@/lib/properties/format/listText";
import {
  formatNumberForInput,
  parseIntegerInput,
  parseNumberInput,
} from "@/lib/properties/format/numberFormat";
import type { PropertyDataType } from "@/lib/properties/model";
import { formatCount } from "@/lib/utils/pluralize";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import { useDraftPropertyField } from "../base/useDraftPropertyField";
import classes from "./ArrayPropertyField.module.css";

export type ArrayDataType = Extract<PropertyDataType, `ARRAY_${string}`>;

/** Typed value of an array: `bigint` or `number` entries, or texts. */
export type ArrayValue = readonly (bigint | number | string)[];

export const isArrayType = (type: PropertyDataType): type is ArrayDataType =>
  type.startsWith("ARRAY_");

interface ArrayConfig {
  parse(
    text: string,
    timeZone: string,
  ): ListTextResult<bigint | number | string>;
  formatEntry(
    entry: ArrayValue[number],
    locale: string,
    timeZone: string,
  ): string;
  /** A line per entry instead of semicolons. */
  lines?: boolean;
  /** Example in en-US notation. */
  placeholder?: string;
}

/** A longer list scrolls, so that it does not push the other fields away. */
const MAX_ROWS = 10;

const formatNumber = (entry: ArrayValue[number], locale: string) =>
  formatNumberForInput(entry as bigint | number, locale);

const ARRAYS: Record<ArrayDataType, ArrayConfig> = {
  ARRAY_INTEGER: {
    parse: (text) => parseNumberList(text, parseIntegerInput),
    formatEntry: formatNumber,
    placeholder: "e.g. 1; 2; 3",
  },
  ARRAY_REAL: {
    parse: (text) => parseNumberList(text, parseNumberInput),
    formatEntry: formatNumber,
    placeholder: "e.g. 1.5; 2.5; 5",
  },
  ARRAY_STRING: {
    parse: (text) =>
      parseLineList(text, (line) => ({
        ok: true,
        value: normalizeTextInput(line),
      })),
    formatEntry: String,
    lines: true,
  },
  ARRAY_TIMESTAMP: {
    parse: (text, timeZone) =>
      parseLineList(text, (line) => parseTimestampText(line, timeZone)),
    formatEntry: (entry, _locale, timeZone) =>
      formatTimestamp(String(entry), timeZone),
    lines: true,
    placeholder: "e.g. 2026-09-30 14:30",
  },
};

export interface ArrayPropertyFieldProps extends PropertyFieldProps<ArrayValue> {
  dataType: ArrayDataType;
}

/**
 * Input for `ARRAY_*` properties
 * ([#607](https://github.com/cckssr/NextLaBIS/issues/607)): the whole list as
 * text, because lists are typed at once or pasted from a spreadsheet. To show
 * a list, use
 * [ListPropertyField](?path=/docs/properties-fields-listpropertyfield--docs).
 *
 * - Numbers are separated by semicolons. Spaces, line breaks, tabs in pasted
 *   text and the brackets of the ELN are read as well. A comma is a decimal separator.
 * - Texts and timestamps have a line each.
 * - The number of entries stands below. A wrong entry is underlined, and a
 *   click on the error selects it.
 *
 * Draft behaviour of `useDraftPropertyField`: a valid text goes to `onChange`
 * at once, an error shows from the first blur on, blur rewrites the text.
 *
 * Decisions: Storybook page "Properties/Introduction", section Lists.
 */
export function ArrayPropertyField(props: ArrayPropertyFieldProps) {
  const { dataType } = props;
  const { parse, formatEntry, lines, placeholder } = ARRAYS[dataType];
  const timeZone = useDisplayTimeZone();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const marksRef = useRef<HTMLDivElement>(null);

  const { shellProps, inputProps, draft } = useDraftPropertyField<ArrayValue>(
    props,
    {
      parse: (text) => parse(text, timeZone),
      format: (value, locale) =>
        value
          .map((entry) => formatEntry(entry, locale, timeZone))
          .join(lines ? "\n" : "; "),
      // View mode is the job of ListPropertyField.
      display: (value) => value.join("; "),
      placeholder: (locale) =>
        placeholder?.replace(
          /(\d)\.(\d)/g,
          `$1${decimalSeparator(locale)}$2`,
        ) ?? "",
      isSame: getPropertyCodec({ code: "", label: "", dataType })?.isSame,
    },
  );

  const result = parse(draft, timeZone);
  const { error } = inputProps;
  // An error of the form or the server says nothing about single entries.
  const ranges = error && !result.ok ? result.ranges : [];

  /** Keeps the marks on their entries, also next to a scroll bar. */
  function alignMarks() {
    const [input, marks] = [inputRef.current, marksRef.current];
    if (!input || !marks) return;
    const borders = 2 * input.clientLeft;
    marks.style.right = `${input.offsetWidth - input.clientWidth - borders}px`;
    marks.scrollTop = input.scrollTop;
  }
  useLayoutEffect(alignMarks);

  function selectFirst({ start, end }: TextRange) {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(start, end);
    // Browsers do not scroll to a selection set by a script.
    const mark = marksRef.current?.querySelector("mark");
    if (mark) input.scrollTop = mark.offsetTop - input.clientHeight / 2;
  }

  const count = result.ok ? (result.value?.length ?? 0) : 0;
  const hint = [
    lines && "One entry per line",
    count > 0 && formatCount(count, "entry", "entries"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <PropertyFieldShell {...shellProps} multiline>
      <Textarea
        {...inputProps}
        ref={inputRef}
        autosize
        minRows={lines ? 2 : 1}
        maxRows={MAX_ROWS}
        onScroll={alignMarks}
        styles={{ input: { fontVariantNumeric: "tabular-nums" } }}
        description={error ? undefined : (inputProps.description ?? hint)}
        error={
          error && ranges.length > 0 ? (
            // The keyboard is in the field already, so Tab leaves out the button.
            <UnstyledButton
              className={classes.error}
              tabIndex={-1}
              onClick={() => selectFirst(ranges[0])}
            >
              {error}
            </UnstyledButton>
          ) : (
            error
          )
        }
        inputContainer={(input) => (
          <Box pos="relative">
            {input}
            {/* Underlines the wrong entries. */}
            {ranges.length > 0 && (
              <div ref={marksRef} className={classes.marks} aria-hidden>
                {markRanges(draft, ranges)}
              </div>
            )}
          </Box>
        )}
      />
    </PropertyFieldShell>
  );
}

/** The text with its wrong entries in `mark` elements. */
function markRanges(text: string, ranges: readonly TextRange[]): ReactNode[] {
  let done = 0;
  const parts = ranges.flatMap(({ start, end }, index) => {
    const before = text.slice(done, start);
    done = end;
    return [
      before,
      <mark key={index} className={classes.mark}>
        {text.slice(start, end)}
      </mark>,
    ];
  });
  return [...parts, text.slice(done)];
}
