import { Group, Skeleton, Stack } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";

/**
 * Outline of [Entities/Files/EntityFilesPage](?path=/docs/entities-files-entityfilespage--docs)
 * while it loads.
 */
export function FilesPageSkeleton() {
  return (
    <LoadingPage>
      <Stack gap="md">
        {/* Breadcrumbs. */}
        <Skeleton height={16} my={6} maw={360} />
        {/* Title and buttons. */}
        <Group justify="space-between">
          <Skeleton height={28} width={280} />
          <Skeleton height={36} width={160} />
        </Group>
        {/* Folders and files. */}
        <Group align="flex-start" wrap="nowrap" gap="lg">
          <Stack gap="xs" w={220} visibleFrom="md">
            <Skeleton height={28} />
            <Skeleton height={28} />
            <Skeleton height={28} />
          </Stack>
          <Stack gap="md" flex={1}>
            <Skeleton height={28} />
            <Skeleton height={20} />
            <Skeleton height={20} />
            <Skeleton height={20} />
          </Stack>
        </Group>
      </Stack>
    </LoadingPage>
  );
}
