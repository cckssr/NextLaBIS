"use client";

import { Select } from "@mantine/core";
import type { Ref } from "react";

import type { RelatedObject } from "@/lib/objects/model";
import {
  OBJECT_SEARCH_TEXTS,
  useObjectSearch,
} from "@/components/properties/reference/useObjectSearch";

export interface ObjectPickerProps {
  /** What picking does, e.g. *Add parent*; also starts the placeholder. */
  label: string;
  /** permIds of objects that are not offered, e.g. because they are chosen. */
  exclude: ReadonlySet<string>;
  /** Finds objects, best matches first; without text, any to start with. */
  onSearch: (text: string) => Promise<RelatedObject[]>;
  onPick: (object: RelatedObject) => void;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Finds objects and hands them over one after the other. It is empty again
 * after each one, so the list of what was chosen belongs to the parent.
 *
 * It searches like the field for `OBJECT` properties (`useObjectSearch`).
 */
export function ObjectPicker({
  label,
  exclude,
  onSearch,
  onPick,
  ref,
}: ObjectPickerProps) {
  const { failed, selectProps } = useObjectSearch({
    onSearch,
    onPick,
    exclude,
    clearAfterPick: true,
    withType: true,
  });

  return (
    <Select
      {...selectProps}
      ref={ref}
      // No label above it: it stands right below the heading of its list.
      aria-label={label}
      placeholder={`${label} by name, code, type, or path`}
      value={null}
      error={failed && OBJECT_SEARCH_TEXTS.failed}
    />
  );
}
