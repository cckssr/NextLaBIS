import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Stack, Title, Text } from "@mantine/core";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getCollectionOverview } from "@/lib/collections/getCollectionOverview";

/**
 * Props for the CollectionPage component.
 *
 * @param params - The route parameters containing the collectionPermId.
 */
export interface CollectionOverviewPageProps {
  params: Promise<{ collectionPermId: OpenbisPermId }>;
}
/**
 * Overview page for a specific collection.
 */
export default async function CollectionOverviewPage({
  params,
}: CollectionOverviewPageProps) {
  const { collectionPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getCollectionOverview(collectionPermId),
    getBreadcrumbs("COLLECTION", collectionPermId),
  ]);
  if (!overview) notFound();

  return (
    <Stack>
      <Breadcrumbs crumbs={crumbs} />
      <Title order={2}>Collection: {overview.collection.code}</Title>
      <Text c="dimmed">Collection details will be displayed here.</Text>
    </Stack>
  );
}
