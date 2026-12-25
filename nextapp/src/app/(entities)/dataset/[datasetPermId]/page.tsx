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
import { getDatasetOverview } from "@/lib/datasets/getDatasetOverview";
import { getEntityName } from "@/lib/entities/getEntityName";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { propertySectionLinks } from "@/lib/properties/form/formSections";

/**
 * Props for the DatasetPage component.
 *
 * @param params - The route parameters containing the datasetPermId.
 */
export interface DatasetPageProps {
  params: Promise<{ datasetPermId: OpenbisPermId }>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: DatasetPageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  const overview = await getDatasetOverview(datasetPermId);
  if (!overview) return {};
  const { dataset, assignments } = overview;
  return {
    title: getEntityName(assignments, dataset.properties) ?? dataset.code,
  };
}

/**
 * Overview page for a specific dataset.
 */
export default async function DatasetPage({ params }: DatasetPageProps) {
  const { datasetPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getDatasetOverview(datasetPermId),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!overview) notFound();
  const { dataset, assignments, referenceObjects, draftKey } = overview;
  const { parents, children, containers, components, files } = overview;

  const name = getEntityName(assignments, dataset.properties);

  return (
    <EntityPageEditProvider entity={dataset}>
      <EntityPageLayout
        kind="DATASET"
        breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
        header={<EntityHeader entity={dataset} name={name} />}
        stickyHeader={
          <EntityStickyHeader
            entity={dataset}
            name={name}
            actions={assignments.length > 0 && <EntityEditButton secondary />}
          />
        }
        identification={<EntityIdentification entity={dataset} />}
        sections={{
          properties: {
            actions: assignments.length > 0 && <EntityEditButton />,
            content: (
              <EntityPropertyFields
                assignments={assignments}
                properties={dataset.properties}
                objects={referenceObjects}
                draftKey={draftKey}
                anchorPrefix="properties"
              />
            ),
            headings: propertySectionLinks(
              "properties",
              assignments,
              dataset.properties,
            ),
          },
          parents: {
            count: parents.length,
            content: <EntityTable rows={parents} />,
          },
          children: {
            count: children.length,
            content: <EntityTable rows={children} />,
          },
          // Most datasets are in none, so an empty section would only be noise.
          containers:
            containers.length > 0
              ? {
                  count: containers.length,
                  content: <EntityTable rows={containers} />,
                }
              : undefined,
          // Only this kind can have components.
          components:
            dataset.datasetKind === "CONTAINER"
              ? {
                  count: components.length,
                  content: <EntityTable rows={components} />,
                }
              : undefined,
          files: files
            ? {
                count: files.length,
                content: <FileTable files={files} />,
              }
            : undefined,
        }}
      />
    </EntityPageEditProvider>
  );
}
