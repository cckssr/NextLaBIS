import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityHeader } from "@/components/entities/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/EntityIdentification.client";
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

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: CollectionOverviewPageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  const overview = await getCollectionOverview(collectionPermId);
  return { title: overview?.collection.code };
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
      header={<EntityHeader entity={collection} />}
      identification={<EntityIdentification entity={collection} />}
      sections={{
        objects: {
          count: objects.length,
          emptyText: "No objects",
          content: <EntityTable rows={objects} />,
        },
      }}
    />
  );
}
