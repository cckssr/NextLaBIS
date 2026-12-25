"use client";

import { Group, SegmentedControl, Text } from "@mantine/core";
import { useId } from "react";

import type { NavigationSort } from "../../lib/navigation/model";

const OPTIONS: { value: NavigationSort; label: string }[] = [
  { value: "changed", label: "Changed" },
  { value: "created", label: "Created" },
  { value: "name", label: "Name" },
];

export interface NavigationSortControlProps {
  value: NavigationSort;
  onChange: (sort: NavigationSort) => void;
}

/** Order of the objects in the side navigation. */
export function NavigationSortControl({
  value,
  onChange,
}: NavigationSortControlProps) {
  const labelId = useId();
  return (
    <Group gap="xs" wrap="nowrap">
      <Text size="xs" c="dimmed" id={labelId}>
        Sort
      </Text>
      <SegmentedControl
        size="xs"
        fullWidth
        flex={1}
        aria-labelledby={labelId}
        data={OPTIONS}
        value={value}
        onChange={(next) => onChange(next as NavigationSort)}
      />
    </Group>
  );
}
