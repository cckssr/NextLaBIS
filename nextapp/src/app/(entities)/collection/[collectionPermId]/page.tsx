import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Text, Title } from "@mantine/core";
import { notFound } from "next/navigation";
import { EntityPageLayout } from "@/components/entities/EntityPageLayout.server";
import { EntityTable } from "@/components/entities/EntityTable.client";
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
  const { collection, objects } = overview;

  return (
    <EntityPageLayout
      kind="COLLECTION"
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      header={
        <div>
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {collection.code}
          </Title>
          <Text size="sm" c="dimmed">
            {collection.collectionType}
          </Text>
        </div>
      }
      sections={{
        objects: {
          count: objects.length,
          emptyText: "No objects",
          content: (
            <EntityTable
              rows={objects.map((object) => ({
                ...object,
                type: object.objectType,
              }))}
            />
          ),
        },
      }}
    />
  );
}
