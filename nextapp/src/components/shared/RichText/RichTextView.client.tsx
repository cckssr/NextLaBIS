"use client";

import { Typography } from "@mantine/core";
import type { MouseEvent } from "react";

import { toViewHtml } from "@/lib/richText/safeHtml";
import classes from "./RichText.module.css";
import { useRichTextNavigation } from "./richTextNavigation";

export interface RichTextViewProps {
  /** The text as openBIS stores it: HTML of the ELN, or plain text. */
  value: string;
}

/**
 * A rich text for reading, e.g. the description of a project. Scripts and
 * everything else that could do harm is removed (`toViewHtml`).
 *
 * Links open in a new tab. One to an object in the ELN opens its page here
 * instead, in the same tab.
 */
export function RichTextView({ value }: RichTextViewProps) {
  const { openbisOrigin, navigate } = useRichTextNavigation();

  /** Opens the page of an object without loading the app again. */
  function handleClick(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    const opensElsewhere =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!navigate || !link || link.target || opensElsewhere) return;
    event.preventDefault();
    navigate(link.getAttribute("href") ?? "");
  }

  return (
    <Typography
      className={classes.text}
      dangerouslySetInnerHTML={{
        __html: toViewHtml(value, { objectPages: { openbisOrigin } }),
      }}
      onClick={handleClick}
    />
  );
}
