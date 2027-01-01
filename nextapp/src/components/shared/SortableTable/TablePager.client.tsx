"use client";

import { Group, Pagination, Text } from "@mantine/core";

export interface TablePagerProps {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  /** Number of rows on all pages. */
  total: number;
  onPage: (page: number) => void;
}

const CONTROL_LABEL = {
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
};

/** Below a table: which rows it shows, and the way to the others. */
export function TablePager({ page, pageSize, total, onPage }: TablePagerProps) {
  const start = (page - 1) * pageSize;
  return (
    <Group justify="space-between" mt="xs">
      <Text size="sm" c="dimmed">
        {`${start + 1}–${Math.min(start + pageSize, total)} of ${total}`}
      </Text>
      <Pagination
        size="sm"
        total={Math.ceil(total / pageSize)}
        value={page}
        onChange={onPage}
        getControlProps={(control) => ({
          "aria-label": CONTROL_LABEL[control],
        })}
      />
    </Group>
  );
}
