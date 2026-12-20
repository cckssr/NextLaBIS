"use client";

import { ActionIcon, Code, JsonInput, Spoiler, Tooltip } from "@mantine/core";
import { IconIndentIncrease } from "@tabler/icons-react";
import { useMemo } from "react";

import {
  findJsonSyntaxError,
  formatJson,
  parseJsonInput,
} from "../../lib/properties/jsonCodecs";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { useDraftPropertyField } from "./useDraftPropertyField";

export type JsonPropertyFieldProps = PropertyFieldProps<string>;

/** Rows of an empty input, so it reads as a text area. */
const MIN_ROWS = 4;

/** Height after which a long document collapses in view mode (~18 lines). */
const COLLAPSED_HEIGHT = 320;

/** Accepts any text: JSON validity is checked by `parseJsonInput`. */
const keepText = (text: string) => text;

/**
 * Field for `JSON` properties (openBIS 7). The value is the JSON text.
 *
 * Edit mode is a Mantine `JsonInput` (monospace, grows with its content).
 * Draft behaviour of `useDraftPropertyField`: valid JSON goes to `onChange`
 * at once, invalid JSON shows its error with line and column from the first
 * blur on. The text is never reformatted on its own, also not on blur:
 * formatting is the explicit "Format JSON" button, so a stored value the
 * user only looked at is never written back changed. Formatting moves only
 * whitespace (`formatJson`); Mantine's `formatOnBlur` is not used because it
 * round-trips through `JSON.parse`, which changes numbers and drops
 * duplicate keys.
 *
 * View mode shows the document formatted (display only, the stored text is
 * unchanged) and collapses long documents behind "Show more". An invalid
 * stored value is shown as stored, with its error.
 *
 * Parse with `jsonCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section JSON.
 */
export function JsonPropertyField(props: JsonPropertyFieldProps) {
  const { shellProps, inputProps, draft, setText } = useDraftPropertyField(
    props,
    {
      parse: parseJsonInput,
      format: (value) => value,
      display: (value) => <JsonView text={value} />,
      placeholder: () => 'e.g. {"excitationNm": 405}',
    },
  );

  const formatted = useMemo(
    () =>
      draft.trim() === "" || findJsonSyntaxError(draft)
        ? null
        : formatJson(draft),
    [draft],
  );
  const canFormat = formatted !== null && formatted !== draft;

  const formatButton = (
    <Tooltip label="Format JSON" withArrow disabled={!canFormat}>
      <ActionIcon
        variant="subtle"
        color="gray"
        size="sm"
        aria-label="Format JSON"
        disabled={!canFormat}
        onClick={() => {
          if (formatted !== null) setText(formatted);
        }}
      >
        <IconIndentIncrease size={16} aria-hidden />
      </ActionIcon>
    </Tooltip>
  );

  return (
    <PropertyFieldShell {...shellProps} multiline>
      <JsonInput
        {...inputProps}
        onChange={setText}
        // Validation is the field's own (decision 28): JsonInput's check
        // would replace the error message with a bare red border.
        deserialize={keepText}
        autosize
        minRows={MIN_ROWS}
        rightSection={formatButton}
        rightSectionPointerEvents="all"
        rightSectionProps={{
          style: { alignItems: "flex-start", paddingTop: 6 },
        }}
      />
    </PropertyFieldShell>
  );
}

/** The document formatted, collapsing behind "Show more" when long. */
function JsonView({ text }: { text: string }) {
  return (
    <Spoiler
      maxHeight={COLLAPSED_HEIGHT}
      showLabel="Show more"
      hideLabel="Show less"
    >
      <Code block style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
        {formatJson(text)}
      </Code>
    </Spoiler>
  );
}
