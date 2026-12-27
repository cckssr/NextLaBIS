import { Box, Group, SimpleGrid, Skeleton, Stack } from "@mantine/core";

import type { EntitySectionIdOf } from "@/lib/entities/entitySections";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";
import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import { EntityPageLayout } from "./EntityPageLayout.server";

export interface EntityPageSkeletonProps {
  /** Known from the address, before anything is loaded. */
  kind: OpenbisEntityKind;
}

/** The sections every page of a kind has. The others appear with the page. */
const SECTIONS: {
  [K in OpenbisEntityKind]: readonly EntitySectionIdOf<K>[];
} = {
  SPACE: ["description", "projects"],
  PROJECT: ["description", "collections", "objects"],
  COLLECTION: ["properties", "objects", "datasets"],
  OBJECT: ["properties", "parents", "children", "datasets"],
  DATASET: ["properties", "parents", "children"],
};

/** Labels with a value below, as many columns as fit. */
function Fields({
  count,
  valueHeight = 16,
}: {
  count: number;
  valueHeight?: number;
}) {
  return (
    <SimpleGrid minColWidth={280} spacing="md" verticalSpacing="lg">
      {Array.from({ length: count }, (_, index) => (
        <Stack key={index} gap="xs">
          <Skeleton height={12} width="40%" />
          <Skeleton height={valueHeight} width="75%" />
        </Stack>
      ))}
    </SimpleGrid>
  );
}

/** Lines of a text or rows of a table. */
function Lines() {
  return (
    <Stack gap="sm">
      <Skeleton height={16} />
      <Skeleton height={16} />
      <Skeleton height={16} width="60%" />
    </Stack>
  );
}

/**
 * Outline of an entity page while it loads. It uses the same
 * [Entities/Page/EntityPageLayout](?path=/docs/entities-page-entitypagelayout--docs)
 * as the page, so the parts stay where they are.
 */
export function EntityPageSkeleton({ kind }: EntityPageSkeletonProps) {
  const Icon = ENTITY_KIND_ICONS[kind];
  const sections = Object.fromEntries(
    SECTIONS[kind].map((id) => [
      id,
      { content: id === "properties" ? <Fields count={6} /> : <Lines /> },
    ]),
  );
  return (
    <LoadingPage>
      <EntityPageLayout<OpenbisEntityKind>
        kind={kind}
        breadcrumbs={<Skeleton height={16} my={6} maw={360} />}
        header={
          <Stack gap="xs">
            <Group gap="xs" wrap="nowrap">
              <Icon size={24} stroke={1.5} aria-hidden />
              <Skeleton height={28} maw={320} />
            </Group>
            <Skeleton height={14} maw={200} />
          </Stack>
        }
        identification={
          <Stack gap="xs">
            <Skeleton height={18} maw={120} />
            {/* Collapsed at first on phones. */}
            <Box visibleFrom="sm">
              <Fields count={4} valueHeight={40} />
            </Box>
          </Stack>
        }
        sections={sections}
      />
    </LoadingPage>
  );
}
