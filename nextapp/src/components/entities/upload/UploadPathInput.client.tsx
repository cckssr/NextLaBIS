"use client";

import { TextInput } from "@mantine/core";
import { useRef, useState } from "react";

export interface UploadPathInputProps {
  /** Path the file would get, with its folders. */
  path: string;
  /** Paths of all chosen files. */
  taken: readonly string[];
  /** With the new path, or the same one to change nothing. */
  onDone: (path: string) => void;
}

/**
 * Changes the path of a file that was chosen for an upload. Enter or leaving
 * the field takes it over, Escape does not. The list says what openBIS would
 * refuse about it.
 */
export function UploadPathInput({ path, taken, onDone }: UploadPathInputProps) {
  const [value, setValue] = useState(path);
  const isDone = useRef(false);
  const next = value.normalize("NFC").replace(/^\/+|\/+$/g, "");
  const isTaken = next !== path && taken.includes(next);

  function finish(result: string) {
    // The field loses the focus when it goes.
    if (isDone.current) return;
    isDone.current = true;
    onDone(result);
  }

  return (
    <TextInput
      size="xs"
      aria-label={`New path of ${path}`}
      value={value}
      onChange={(event) => setValue(event.currentTarget.value)}
      error={isTaken && "Another chosen file has this path"}
      onBlur={() => finish(next === "" || isTaken ? path : next)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          // Not for the dialog around it.
          event.stopPropagation();
          finish(path);
        }
        if (event.key !== "Enter" || isTaken) return;
        event.preventDefault();
        finish(next || path);
      }}
      autoFocus
    />
  );
}
