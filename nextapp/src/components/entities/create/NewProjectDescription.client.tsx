"use client";

import { Textarea } from "@mantine/core";
import { useMemo, useRef } from "react";

import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";

export interface NewProjectDescriptionProps {
  value: string;
  onChange: (value: string) => void;
}

/** What the new project is about. A part of the edit mode, always optional. */
export function NewProjectDescription({
  value,
  onChange,
}: NewProjectDescriptionProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const changed = value !== "";
  const fields = useMemo(
    () =>
      changed
        ? [
            {
              key: "new-project-description",
              label: "Description",
              changed,
              hasError: false,
            },
          ]
        : [],
    [changed],
  );
  const { saving } = useEntityEditPart(
    { fields, locked: false, backup: "none" },
    {
      prepare: () => ({}),
      applyResult: () => [],
      discard: () => {
        onChange("");
        return () => onChange(value);
      },
      focus: () => ref.current?.focus(),
      focusFirstError: () => false,
      focusField: () => ref.current?.focus(),
    },
  );
  return (
    <Textarea
      ref={ref}
      label="Description"
      autosize
      minRows={4}
      disabled={saving}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}
