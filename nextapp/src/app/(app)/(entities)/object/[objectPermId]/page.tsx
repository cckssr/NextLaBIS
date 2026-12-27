import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { EditableEntityPage } from "@/components/entities/page/EditableEntityPage.server";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getEntityName } from "@/lib/entities/getEntityName";
import { getEntityFiles } from "@/lib/files/getEntityFiles";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";

/**
 * Props for the ObjectPage component.
 *
 * @param params - The route parameters containing the objectPermId.
 */
export interface ObjectPageProps {
  params: Promise<{ objectPermId: OpenbisPermId }>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: ObjectPageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  const overview = await getObjectOverview(objectPermId);
  if (!overview) return {};
  const { object, assignments } = overview;
  return {
    title: getEntityName(assignments, object.properties) ?? object.code,
  };
}

/**
 * Overview page for a specific object.
 */
export default async function ObjectPage({ params }: ObjectPageProps) {
  const { objectPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getObjectOverview(objectPermId),
    getBreadcrumbs("OBJECT", objectPermId),
  ]);
  if (!overview) notFound();

  const { object, parents, children, container, components, datasets } =
    overview;
  const { files, filesError } = await getEntityFiles(object);

  return (
    <EditableEntityPage
      entity={object}
      name={getEntityName(overview.assignments, object.properties)}
      properties={overview}
      canEdit={overview.canEdit}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      actions={
        // A type without properties leaves nothing to take over.
        overview.canEdit &&
        overview.assignments.length > 0 && (
          <NewEntityButton kind="OBJECT" sourceId={object.permId} />
        )
      }
      sections={{
        parents: {
          count: parents.length,
          content: <EntityTable rows={parents} />,
        },
        children: {
          count: children.length,
          content: <EntityTable rows={children} />,
        },
        // Most objects have neither, so empty sections would only be noise.
        container: container
          ? { content: <EntityTable rows={[container]} /> }
          : undefined,
        components:
          components.length > 0
            ? {
                count: components.length,
                content: <EntityTable rows={components} />,
              }
            : undefined,
        datasets: {
          count: datasets.length,
          content: <EntityTable rows={datasets} />,
        },
        files: files
          ? {
              count: files.length,
              error: filesError,
              content: <FileTable kind="OBJECT" files={files} />,
            }
          : undefined,
      }}
    />
  );
}
