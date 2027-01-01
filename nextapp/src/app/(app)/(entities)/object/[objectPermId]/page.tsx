import { Group } from "@mantine/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityActionMenu } from "@/components/entities/actions/EntityActionMenu.client";
import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { EditableEntityPage } from "@/components/entities/page/EditableEntityPage.server";
import { ObjectRelationFields } from "@/components/entities/relations/ObjectRelationFields.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { AllFilesLink } from "@/components/entities/files/AllFilesLink.client";
import { NewFolderButton } from "@/components/entities/files/NewFolderButton.client";
import { FileDropArea } from "@/components/entities/upload/FileDropArea.client";
import { UploadFilesButton } from "@/components/entities/upload/UploadFilesButton.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getComments } from "@/lib/comments/getComments";
import { countContents } from "@/lib/entities/deletion";
import { getActionRights } from "@/lib/entities/getActionRights";
import { getEntityName } from "@/lib/entities/getEntityName";
import { getEntityFiles } from "@/lib/files/getEntityFiles";
import { getPastValues } from "@/lib/history/getEntityState";
import { parsePastValues } from "@/lib/history/historyView";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";
import type { ObjectOverview, ObjectRelation } from "@/lib/objects/model";

/**
 * Props for the ObjectPage component.
 *
 * @param params - The route parameters containing the objectPermId.
 * @param searchParams - Old values to start editing with (`pastValuesHref`).
 */
export interface ObjectPageProps {
  params: Promise<{ objectPermId: OpenbisPermId }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: ObjectPageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  const overview = await getObjectOverview(objectPermId);
  if (!overview) return { title: "Not found" };
  const { object, assignments } = overview;
  return {
    title: getEntityName(assignments, object.properties) ?? object.code,
  };
}

interface RelationSectionInput {
  linked: ObjectOverview["parents"];
  /** The objects linked the other way round. */
  others: ObjectOverview["parents"];
  /** The object is frozen for this relation. */
  frozen: boolean;
}

/**
 * Overview page for a specific object.
 */
export default async function ObjectPage({
  params,
  searchParams,
}: ObjectPageProps) {
  const { objectPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getObjectOverview(objectPermId),
    getBreadcrumbs("OBJECT", objectPermId),
  ]);
  if (!overview) notFound();

  const { object, parents, children, container, components, datasets } =
    overview;
  const { files, folders, filesError } = await getEntityFiles(object);
  const { canEdit, canCreate, canCreateDataset, canUploadFiles, draftKey } =
    overview;

  /** A section that lists the parents or children, and edits them. */
  function relationSection(
    relation: ObjectRelation,
    { linked, others, frozen }: RelationSectionInput,
  ) {
    return {
      count: linked.length,
      editable: canEdit,
      content: canEdit ? (
        <ObjectRelationFields
          relation={relation}
          objects={linked}
          // openBIS allows no circles.
          exclude={[object.permId, ...others.map(({ permId }) => permId)]}
          frozen={frozen}
          draftKey={draftKey}
        />
      ) : (
        <EntityTable rows={linked} />
      ),
    };
  }

  const comments = await getComments(overview.assignments, object.properties);

  const fileTable = files && (
    <FileTable
      kind="OBJECT"
      ownerPermId={object.permId}
      files={files}
      folders={folders}
      canOrganise={canEdit && !object.frozenForFiles}
    />
  );

  return (
    <EditableEntityPage
      entity={object}
      name={getEntityName(overview.assignments, object.properties)}
      properties={overview}
      canEdit={canEdit}
      proposals={await getPastValues(
        "OBJECT",
        objectPermId,
        parsePastValues(await searchParams),
      )}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      actions={
        <EntityActionMenu
          entity={object}
          canCreateChild={canCreate}
          // A type without properties leaves nothing to take over.
          canDuplicate={canCreate && overview.assignments.length > 0}
          rights={await getActionRights(object)}
          contents={countContents({
            component: components.length,
            dataset: datasets.length,
          })}
        />
      }
      comments={comments}
      sections={{
        parents: relationSection("parents", {
          linked: parents,
          others: children,
          frozen: object.frozenForParents,
        }),
        children: relationSection("children", {
          linked: children,
          others: parents,
          frozen: object.frozenForChildren,
        }),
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
          actions: canCreateDataset && (
            <NewEntityButton kind="DATASET" place={object} />
          ),
          content: <EntityTable rows={datasets} />,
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
                        owner={object}
                        files={files}
                        folders={folders}
                      />
                      <UploadFilesButton
                        owner={object}
                        files={files}
                        folders={folders}
                      />
                    </>
                  )}
                  {files.length > 0 && (
                    <AllFilesLink kind="OBJECT" permId={object.permId} />
                  )}
                </Group>
              ),
              // Also without files, for the area to drop some.
              shownEmpty: canUploadFiles || (folders?.length ?? 0) > 0,
              content: canUploadFiles ? (
                <FileDropArea owner={object} files={files} folders={folders}>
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
