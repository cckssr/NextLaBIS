"use client";

import { ActionIcon, Group, SegmentedControl, Text } from "@mantine/core";
import { IconSortAscending, IconSortDescending } from "@tabler/icons-react";
import { useId } from "react";

import {
  DEFAULT_SORT_DIRECTION,
  type NavigationSort,
} from "@/lib/navigation/model";

const OPTIONS: { value: NavigationSort["by"]; label: string }[] = [
  { value: "changed", label: "Changed" },
  { value: "created", label: "Created" },
  { value: "name", label: "Name" },
];

function directionLabel({ by, direction }: NavigationSort): string {
  if (by === "name") return direction === "asc" ? "A to Z" : "Z to A";
  return direction === "asc" ? "Oldest first" : "Newest first";
}

export interface NavigationSortControlProps {
  value: NavigationSort;
  onChange: (sort: NavigationSort) => void;
}

/**
 * Order of the entries in the side navigation. Another field starts in its
 * usual direction: dates with the newest, names with A.
 */
export function NavigationSortControl({
  value,
  onChange,
}: NavigationSortControlProps) {
  const labelId = useId();
  const isAscending = value.direction === "asc";
  const label = directionLabel(value);
  const DirectionIcon = isAscending ? IconSortAscending : IconSortDescending;
  return (
    <Group gap="xs" wrap="nowrap">
      <Text size="xs" c="dimmed" id={labelId}>
        Sort
      </Text>
      {/* What to sort by. */}
      <SegmentedControl
        size="xs"
        fullWidth
        flex={1}
        aria-labelledby={labelId}
        data={OPTIONS}
        value={value.by}
        onChange={(next) => {
          const by = next as NavigationSort["by"];
          onChange({ by, direction: DEFAULT_SORT_DIRECTION[by] });
        }}
      />
      {/* Shows the direction and reverses it. */}
      <ActionIcon
        variant="default"
        size="md"
        aria-label={`${label}, reverse order`}
        title={label}
        onClick={() =>
          onChange({ ...value, direction: isAscending ? "desc" : "asc" })
        }
      >
        <DirectionIcon size={16} />
      </ActionIcon>
    </Group>
  );
}
