import { Group } from "@mantine/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityActionMenu } from "@/components/entities/actions/EntityActionMenu.client";
import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { EditableEntityPage } from "@/components/entities/page/EditableEntityPage.server";
import { EntityListTable } from "@/components/entities/tables/EntityListTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { AllFilesLink } from "@/components/entities/files/AllFilesLink.client";
import { NewFolderButton } from "@/components/entities/files/NewFolderButton.client";
import { FileDropArea } from "@/components/entities/upload/FileDropArea.client";
import { UploadFilesButton } from "@/components/entities/upload/UploadFilesButton.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getCollectionOverview } from "@/lib/collections/getCollectionOverview";
import { getComments } from "@/lib/comments/getComments";
import { countContents } from "@/lib/entities/deletion";
import { getActionRights } from "@/lib/entities/getActionRights";
import { getEntityName } from "@/lib/entities/getEntityName";
import { getEntityFiles } from "@/lib/files/getEntityFiles";
import { getPastValues } from "@/lib/history/getEntityState";
import { parsePastValues } from "@/lib/history/historyView";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";

/**
 * Props for the CollectionPage component.
 *
 * @param params - The route parameters containing the collectionPermId.
 * @param searchParams - Old values to start editing with (`pastValuesHref`).
 */
export interface CollectionOverviewPageProps {
  params: Promise<{ collectionPermId: OpenbisPermId }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: CollectionOverviewPageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  const overview = await getCollectionOverview(collectionPermId);
  if (!overview) return { title: "Not found" };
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
  searchParams,
}: CollectionOverviewPageProps) {
  const { collectionPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getCollectionOverview(collectionPermId),
    getBreadcrumbs("COLLECTION", collectionPermId),
  ]);
  if (!overview) notFound();
  const {
    collection,
    objects,
    datasets,
    canEdit,
    canCreate,
    canCreateDataset,
    canUploadFiles,
  } = overview;
  const place = { kind: collection.kind, id: collection.permId };
  const { files, folders, filesError } = await getEntityFiles(collection);

  const comments = await getComments(
    overview.assignments,
    collection.properties,
  );

  const fileTable = files && (
    <FileTable
      kind="COLLECTION"
      ownerPermId={collection.permId}
      files={files}
      folders={folders}
      canOrganise={canEdit && !collection.frozenForFiles}
    />
  );

  return (
    <EditableEntityPage
      entity={collection}
      name={getEntityName(overview.assignments, collection.properties)}
      properties={overview}
      canEdit={canEdit}
      proposals={await getPastValues(
        "COLLECTION",
        collectionPermId,
        parsePastValues(await searchParams),
      )}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      comments={comments}
      actions={
        <EntityActionMenu
          entity={collection}
          rights={await getActionRights(collection)}
          contents={countContents({
            object: objects.total,
            dataset: datasets.total,
          })}
        />
      }
      sections={{
        objects: {
          count: objects.total,
          actions: canCreate && !collection.frozenForObjects && (
            <NewEntityButton kind="OBJECT" place={collection} />
          ),
          content: (
            <EntityListTable
              list={{ kind: "OBJECT", place }}
              firstPage={objects}
            />
          ),
        },
        datasets: {
          count: datasets.total,
          actions: canCreateDataset && (
            <NewEntityButton kind="DATASET" place={collection} />
          ),
          content: (
            <EntityListTable
              list={{ kind: "DATASET", place }}
              firstPage={datasets}
              ownerColumn="object"
            />
          ),
        },
        files: files
          ? {
              count: files.length,
              error: filesError,
              actions: !filesError && (
                <Group gap="xs">
                  {canUploadFiles && (
                    <>
                      <NewFolderButton
                        owner={collection}
                        files={files}
                        folders={folders}
                      />
                      <UploadFilesButton
                        owner={collection}
                        files={files}
                        folders={folders}
                      />
                    </>
                  )}
                  {files.length > 0 && (
                    <AllFilesLink
                      kind="COLLECTION"
                      permId={collection.permId}
                    />
                  )}
                </Group>
              ),
              // Also without files, for the area to drop some.
              shownEmpty: canUploadFiles || (folders?.length ?? 0) > 0,
              content: canUploadFiles ? (
                <FileDropArea
                  owner={collection}
                  files={files}
                  folders={folders}
                >
                  {fileTable}
                </FileDropArea>
              ) : (
                fileTable
              ),
            }
          : undefined,
      }}
    />
  );
}
