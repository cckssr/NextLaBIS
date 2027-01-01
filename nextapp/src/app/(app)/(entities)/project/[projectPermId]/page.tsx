import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityActionMenu } from "@/components/entities/actions/EntityActionMenu.client";
import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { DescribedEntityPage } from "@/components/entities/page/DescribedEntityPage.server";
import { EntityListTable } from "@/components/entities/tables/EntityListTable.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { countContents } from "@/lib/entities/deletion";
import { getActionRights } from "@/lib/entities/getActionRights";
import { getProjectOverview } from "@/lib/projects/getProjectOverview";

/**
 * Props for the ProjectOverviewPage component.
 *
 * @param params - The route parameters containing the projectPermId.
 */
export interface ProjectOverviewPageProps {
  params: Promise<{ projectPermId: OpenbisPermId }>;
}

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: ProjectOverviewPageProps): Promise<Metadata> {
  const { projectPermId } = await params;
  const overview = await getProjectOverview(projectPermId);
  return { title: overview?.project.code ?? "Not found" };
}

/**
 * Overview page for a specific project.
 */
export default async function ProjectOverviewPage({
  params,
}: ProjectOverviewPageProps) {
  const { projectPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getProjectOverview(projectPermId),
    getBreadcrumbs("PROJECT", projectPermId),
  ]);
  if (!overview) notFound();
  const { project, collections, objects, draftKey, canEdit, canCreate } =
    overview;

  return (
    <DescribedEntityPage
      entity={project}
      draftKey={draftKey}
      canEdit={canEdit}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      actions={
        <EntityActionMenu
          entity={project}
          rights={await getActionRights(project)}
          contents={countContents({
            collection: collections.length,
            object: objects.total,
          })}
        />
      }
      sections={{
        collections: {
          count: collections.length,
          actions: canCreate && !project.frozenForCollections && (
            <NewEntityButton kind="COLLECTION" place={project} />
          ),
          content: <EntityTable rows={collections} />,
        },
        objects: {
          // Not all objects of the project, see `isInProjectOverview`.
          title: "Objects in overview",
          count: objects.total,
          actions: canCreate && !project.frozenForObjects && (
            <NewEntityButton kind="OBJECT" place={project} />
          ),
          emptyText:
            "No objects marked “Show in project overview” or without a collection",
          content: (
            <EntityListTable
              list={{
                kind: "OBJECT",
                place: { kind: project.kind, id: project.permId },
              }}
              firstPage={objects}
              ownerColumn="collection"
            />
          ),
        },
      }}
    />
  );
}
