import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityHeader } from "@/components/entities/page/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/page/EntityIdentification.client";
import { EntityPageEditProvider } from "@/components/entities/page/EntityPageEditProvider.client";
import { EntityPageLayout } from "@/components/entities/page/EntityPageLayout.server";
import { EntityStickyHeader } from "@/components/entities/page/EntityStickyHeader.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getCollectionOverview } from "@/lib/collections/getCollectionOverview";
import { getEntityName } from "@/lib/entities/getEntityName";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { propertySectionLinks } from "@/lib/properties/form/formSections";

/**
 * Props for the CollectionPage component.
 *
 * @param params - The route parameters containing the collectionPermId.
 */
export interface CollectionOverviewPageProps {
  params: Promise<{ collectionPermId: OpenbisPermId }>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: CollectionOverviewPageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  const overview = await getCollectionOverview(collectionPermId);
  if (!overview) return {};
  const { collection, assignments } = overview;
  return {
    title: getEntityName(assignments, collection.properties) ?? collection.code,
  };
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
  const {
    collection,
    assignments,
    referenceObjects,
    draftKey,
    objects,
    datasets,
    files,
  } = overview;

  const name = getEntityName(assignments, collection.properties);

  return (
    <EntityPageEditProvider entity={collection}>
      <EntityPageLayout
        kind="COLLECTION"
        breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
        header={<EntityHeader entity={collection} name={name} />}
        stickyHeader={
          <EntityStickyHeader
            entity={collection}
            name={name}
            actions={assignments.length > 0 && <EntityEditButton secondary />}
          />
        }
        identification={<EntityIdentification entity={collection} />}
        sections={{
          properties: {
            actions: assignments.length > 0 && <EntityEditButton />,
            content: (
              <EntityPropertyFields
                assignments={assignments}
                properties={collection.properties}
                objects={referenceObjects}
                draftKey={draftKey}
                anchorPrefix="properties"
              />
            ),
            headings: propertySectionLinks(
              "properties",
              assignments,
              collection.properties,
            ),
          },
          objects: {
            count: objects.length,
            content: <EntityTable rows={objects} />,
          },
          datasets: {
            count: datasets.length,
            content: <EntityTable rows={datasets} ownerColumns={["object"]} />,
          },
          files: files
            ? { count: files.length, content: <FileTable files={files} /> }
            : undefined,
        }}
      />
    </EntityPageEditProvider>
  );
}
