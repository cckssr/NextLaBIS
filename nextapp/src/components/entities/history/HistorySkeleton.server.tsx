import { Divider, Group, Skeleton, Stack } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";

/** One item of the timeline: who and when, and two changes. */
function Item() {
  return (
    <Group gap="md" align="flex-start" wrap="nowrap">
      <Skeleton height={26} circle />
      <Stack gap="xs" flex={1}>
        <Skeleton height={16} maw={220} />
        <Skeleton height={14} maw={420} />
        <Skeleton height={14} maw={360} />
      </Stack>
    </Group>
  );
}

/**
 * Outline of [Entities/History/EntityHistoryPage](?path=/docs/entities-history-entityhistorypage--docs)
 * while it loads.
 */
export function HistorySkeleton() {
  return (
    <LoadingPage>
      <Stack gap="md" maw={980}>
        {/* Breadcrumbs. */}
        <Skeleton height={16} my={6} maw={360} />
        {/* Title and filters. */}
        <Skeleton height={28} maw={320} />
        <Skeleton height={26} maw={480} />
        <Divider />
        {/* The first day. */}
        <Skeleton height={18} maw={180} />
        <Item />
        <Item />
        <Item />
      </Stack>
    </LoadingPage>
  );
}
