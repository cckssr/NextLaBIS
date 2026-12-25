"use client";

import { TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";

export interface NavigationFilterProps {
  "aria-label": string;
  value: string;
  onChange: (value: string) => void;
  /** Takes the focus when a drawer opens. */
  "data-autofocus"?: boolean;
}

/** Client Component: reports what is typed. */
export function NavigationFilter({
  onChange,
  ...props
}: NavigationFilterProps) {
  return (
    <TextInput
      {...props}
      type="search"
      size="xs"
      placeholder="Filter by name or code"
      leftSection={<IconSearch size={14} aria-hidden />}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}
