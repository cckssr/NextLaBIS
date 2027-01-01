import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityActionMenu } from "@/components/entities/actions/EntityActionMenu.client";
import { EditableEntityPage } from "@/components/entities/page/EditableEntityPage.server";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { AllFilesLink } from "@/components/entities/files/AllFilesLink.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getDatasetOverview } from "@/lib/datasets/getDatasetOverview";
import { getComments } from "@/lib/comments/getComments";
import { countContents } from "@/lib/entities/deletion";
import { getActionRights } from "@/lib/entities/getActionRights";
import { getEntityName } from "@/lib/entities/getEntityName";
import { firstFolderWithChoice } from "@/lib/files/fileTree";
import { getEntityFiles } from "@/lib/files/getEntityFiles";
import { getPastValues } from "@/lib/history/getEntityState";
import { parsePastValues } from "@/lib/history/historyView";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";

/**
 * Props for the DatasetPage component.
 *
 * @param params - The route parameters containing the datasetPermId.
 * @param searchParams - Old values to start editing with (`pastValuesHref`).
 */
export interface DatasetPageProps {
  params: Promise<{ datasetPermId: OpenbisPermId }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: DatasetPageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  const overview = await getDatasetOverview(datasetPermId);
  if (!overview) return { title: "Not found" };
  const { dataset, assignments } = overview;
  return {
    title: getEntityName(assignments, dataset.properties) ?? dataset.code,
  };
}

/**
 * Overview page for a specific dataset.
 */
export default async function DatasetPage({
  params,
  searchParams,
}: DatasetPageProps) {
  const { datasetPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getDatasetOverview(datasetPermId),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!overview) notFound();
  const { dataset, parents, children, containers, components } = overview;
  const { files, filesError } = await getEntityFiles(dataset);

  const comments = await getComments(overview.assignments, dataset.properties);

  return (
    <EditableEntityPage
      entity={dataset}
      name={getEntityName(overview.assignments, dataset.properties)}
      properties={overview}
      canEdit={overview.canEdit}
      proposals={await getPastValues(
        "DATASET",
        datasetPermId,
        parsePastValues(await searchParams),
      )}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      comments={comments}
      actions={
        <EntityActionMenu
          entity={dataset}
          rights={await getActionRights(dataset)}
          contents={countContents({
            // Only for a container; its children stay.
            component: components.length,
          })}
        />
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
              error: filesError,
              actions: files.length > 0 && (
                <AllFilesLink
                  kind="DATASET"
                  permId={dataset.permId}
                  firstFolder={firstFolderWithChoice(files)}
                />
              ),
              content: (
                <FileTable
                  kind="DATASET"
                  ownerPermId={dataset.permId}
                  files={files}
                />
              ),
            }
          : undefined,
      }}
    />
  );
}
