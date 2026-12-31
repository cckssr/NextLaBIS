import { Group, Skeleton, Stack, Title } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";

/**
 * Outline of [Search/SearchPage](?path=/docs/search-searchpage--docs) while
 * the first results load.
 */
export function SearchPageSkeleton() {
  return (
    <LoadingPage>
      <Stack gap="md">
        <Title order={1}>Search</Title>
        {/* Text and button. */}
        <Group gap="xs" wrap="nowrap">
          <Skeleton height={36} flex={1} />
          <Skeleton height={36} width={86} />
        </Group>
        {/* Kinds of results. */}
        <Skeleton height={36} maw={360} />
        {/* Results. */}
        {["a", "b", "c", "d", "e", "f"].map((row) => (
          <Skeleton key={row} height={28} />
        ))}
      </Stack>
    </LoadingPage>
  );
}
