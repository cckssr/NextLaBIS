"use client";

import { TextInput, type TextInputProps } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import type { KeyboardEvent, RefObject } from "react";

export interface NavigationFilterProps extends Pick<TextInputProps, "flex"> {
  "aria-label": string;
  value: string;
  onChange: (value: string) => void;
  /** Contains the entries; the down arrow moves to the first one. */
  entriesRef?: RefObject<HTMLElement | null>;
  /** Takes the focus when a drawer opens. */
  "data-autofocus"?: boolean;
}

/**
 * Filter of the side navigation. Escape clears it, the down arrow leaves it.
 *
 * Client Component: reports what is typed.
 */
export function NavigationFilter({
  value,
  onChange,
  entriesRef,
  ...props
}: NavigationFilterProps) {
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && value) {
      event.preventDefault();
      onChange("");
    } else if (event.key === "ArrowDown") {
      const entry = entriesRef?.current?.querySelector<HTMLElement>(
        "[role=treeitem][tabindex='0']",
      );
      if (!entry) return;
      event.preventDefault();
      entry.focus();
    }
  }

  return (
    <TextInput
      {...props}
      value={value}
      type="search"
      size="xs"
      placeholder="Filter by name or code"
      leftSection={<IconSearch size={14} aria-hidden />}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={handleKeyDown}
      // The first Escape clears the filter, the next one closes the drawer.
      data-mantine-stop-propagation={value !== "" || undefined}
    />
  );
}
