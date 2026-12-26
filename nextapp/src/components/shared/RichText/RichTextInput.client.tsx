"use client";

import { Paper } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { lazy, Suspense } from "react";

import classes from "./RichText.module.css";
import { RichTextView } from "./RichTextView";

/** Large, and only needed for editing. */
const RichTextEditor = lazy(() =>
  import("./RichTextEditor.client").then((module) => ({
    default: module.RichTextEditor,
  })),
);

export interface RichTextInputProps {
  /**
   * The text as stored; `""` for none. Read once: give the component another
   * `key` to replace the text from outside.
   */
  value: string;
  /** Called with the HTML to store, or `null` when the text is empty. */
  onChange: (value: string | null) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Id of the editable text. */
  id: string;
  /** Name of the field; the toolbar is named after it. */
  label: string;
  /** Id of the element with the label. */
  labelledBy: string;
  /** Ids of the elements with a hint or an error. */
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
}

/**
 * Input for a rich text that the openBIS ELN can read and edit as well. Until
 * the editor has loaded, the text is shown for reading.
 *
 * Label, hint, and error are up to the field around it.
 */
export function RichTextInput(props: RichTextInputProps) {
  const mounted = useMounted();
  const loading = (
    <Paper className={classes.frame} aria-busy>
      <div className={classes.reading}>
        {props.value !== "" && <RichTextView value={props.value} />}
      </div>
    </Paper>
  );
  // The editor needs the DOM, so the server never renders it.
  if (!mounted) return loading;
  return (
    <Suspense fallback={loading}>
      <RichTextEditor {...props} />
    </Suspense>
  );
}
