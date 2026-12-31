"use client";

import { Paper } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { lazy, Suspense, useState } from "react";

import classes from "./RichText.module.css";
import type { RichTextObjectForm } from "./RichTextObjectButton.client";
import { RichTextView } from "./RichTextView.client";

/** Large, and only needed for editing. */
const RichTextEditor = lazy(() =>
  import("./RichTextEditor.client").then((module) => ({
    default: module.RichTextEditor,
  })),
);

export interface RichTextInputProps {
  /**
   * The text; `""` for none. A value that does not come from `onChange`, e.g.
   * after a reset, replaces the text and its undo history.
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
  /** Puts the cursor into the text once the editor has loaded. */
  autoFocus?: boolean;
  /** Form to choose an object to link; without it there is no button for that. */
  objectForm?: RichTextObjectForm;
}

/**
 * Input for a rich text that the openBIS ELN can read and edit as well. Until
 * the editor has loaded, the text is shown for reading.
 *
 * Label, hint, and error are up to the field around it. In a disabled
 * `fieldset` it cannot be edited, like other inputs.
 */
export function RichTextInput(props: RichTextInputProps) {
  const mounted = useMounted();
  // The editor reads its text once, so a value from outside starts a new one.
  const [reported, setReported] = useState(props.value);
  const [revision, setRevision] = useState(0);
  if (props.value !== reported) {
    setReported(props.value);
    setRevision(revision + 1);
  }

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
      <RichTextEditor
        key={revision}
        {...props}
        onChange={(next) => {
          setReported(next ?? "");
          props.onChange(next);
        }}
      />
    </Suspense>
  );
}
