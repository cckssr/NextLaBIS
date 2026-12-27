import { Typography } from "@mantine/core";

import { toViewHtml } from "@/lib/richText/safeHtml";
import classes from "./RichText.module.css";

export interface RichTextViewProps {
  /** The text as openBIS stores it: HTML of the ELN, or plain text. */
  value: string;
}

/**
 * A rich text for reading, e.g. the description of a project. Scripts and
 * everything else that could do harm is removed (`toViewHtml`). Works in
 * Server Components, where it sends no code to the browser.
 */
export function RichTextView({ value }: RichTextViewProps) {
  return (
    <Typography
      className={classes.text}
      dangerouslySetInnerHTML={{ __html: toViewHtml(value) }}
    />
  );
}
