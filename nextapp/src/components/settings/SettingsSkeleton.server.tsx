import { Skeleton, Stack } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";

/** Outline of a list or a type while it loads; the navigation stays. */
export function SettingsSkeleton() {
  return (
    <LoadingPage>
      <Stack gap="md">
        {/* Title, and filters or details. */}
        <Skeleton height={28} maw={240} />
        <Skeleton height={36} />
        {/* Rows. */}
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} height={24} />
        ))}
      </Stack>
    </LoadingPage>
  );
}
