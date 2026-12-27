import { SimpleGrid, Skeleton, Stack } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";

/**
 * Outline of a page for a new entity while it loads. The list of types and the
 * form share it, because the address of the page does not reach its loading
 * state.
 */
export function NewEntitySkeleton() {
  return (
    <LoadingPage>
      <Stack gap="lg">
        {/* The way back, or what else can be created. */}
        <Skeleton height={36} maw={320} />
        {/* What is created. */}
        <Stack gap="xs">
          <Skeleton height={28} maw={240} />
          <Skeleton height={14} maw={400} />
        </Stack>
        {/* Types or fields. */}
        <SimpleGrid minColWidth={280} spacing="md" verticalSpacing="lg">
          {Array.from({ length: 6 }, (_, index) => (
            <Stack key={index} gap="xs">
              <Skeleton height={12} width="40%" />
              <Skeleton height={36} />
            </Stack>
          ))}
        </SimpleGrid>
      </Stack>
    </LoadingPage>
  );
}
