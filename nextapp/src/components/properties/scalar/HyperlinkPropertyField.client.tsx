"use client";

import {
  Anchor,
  Group,
  TextInput,
  Tooltip,
  VisuallyHidden,
} from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";

import { parseHyperlinkInput } from "@/lib/properties/codecs/hyperlinkCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useDraftPropertyField } from "../base/useDraftPropertyField";

export type HyperlinkPropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `HYPERLINK` properties. Accepts `http://`, `https://` and
 * `ftp://` links. View mode shows the URL as a link that opens in a new tab,
 * on one line and cut off with an ellipsis where the width runs out; a
 * tooltip shows the full URL. A stored value that is not a valid link is
 * shown as plain text with its error, never as a link.
 *
 * Parse with `hyperlinkCodec`. Draft behaviour of `useDraftPropertyField`:
 * valid text goes to `onChange` at once, an error shows from the first blur
 * on, blur trims and adds a missing `https://`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * HYPERLINK.
 */
export function HyperlinkPropertyField(props: HyperlinkPropertyFieldProps) {
  const { shellProps, inputProps } = useDraftPropertyField(props, {
    parse: parseHyperlinkInput,
    format: (value) => value,
    display: (value) => <HyperlinkView url={value} />,
    placeholder: () => "e.g. https://example.org/protocol",
    toCopyText: (value) => value,
  });
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput {...inputProps} type="url" inputMode="url" />
    </PropertyFieldShell>
  );
}

/**
 * The URL on one line, cut off with an ellipsis where the width runs out,
 * with the full URL in a tooltip and an external-link icon.
 */
export function HyperlinkView({ url }: { url: string }) {
  return (
    <Group gap={4} wrap="nowrap" maw="100%" miw={0}>
      {/* The link, with the full URL in a tooltip. */}
      <Tooltip
        label={url}
        multiline
        w={320}
        withArrow
        events={{ hover: true, focus: true, touch: true }}
        style={{ overflowWrap: "anywhere" }}
      >
        <Anchor
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          truncate="end"
          pos="relative"
        >
          {url}
          <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
        </Anchor>
      </Tooltip>
      {/* Sign that it opens in a new tab. */}
      <IconExternalLink size={12} aria-hidden style={{ flexShrink: 0 }} />
    </Group>
  );
}
