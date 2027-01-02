import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityActionMenu } from "@/components/entities/actions/EntityActionMenu.client";
import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { DescribedEntityPage } from "@/components/entities/page/DescribedEntityPage.server";
import { EntityListTable } from "@/components/entities/tables/EntityListTable.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { AddRoleButton } from "@/components/settings/AddRoleButton.client";
import { RoleTable } from "@/components/settings/RoleTable.client";
import { getSpaceAccess } from "@/lib/access/getAccess";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { countContents } from "@/lib/entities/deletion";
import { getActionRights } from "@/lib/entities/getActionRights";
import { getSpaceOverview } from "@/lib/spaces/getSpaceOverview";

/**
 * Props for the SpaceOverviewPage component.
 *
 * @param params - The route parameters containing the spaceCode.
 */
export interface SpaceOverviewPageProps {
  params: Promise<{ spaceCode: string }>;
}

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: SpaceOverviewPageProps): Promise<Metadata> {
  const { spaceCode } = await params;
  const overview = await getSpaceOverview(spaceCode);
  return { title: overview?.space.code ?? "Not found" };
}

/**
 * Overview page for a specific space.
 */
export default async function SpaceOverviewPage({
  params,
}: SpaceOverviewPageProps) {
  const { spaceCode } = await params;
  const [overview, crumbs, access] = await Promise.all([
    getSpaceOverview(spaceCode),
    getBreadcrumbs("SPACE", spaceCode),
    getSpaceAccess(spaceCode),
  ]);
  if (!overview) notFound();
  const { space, projects, objects, draftKey, canEdit, canCreate } = overview;

  return (
    <DescribedEntityPage
      entity={space}
      draftKey={draftKey}
      canEdit={canEdit}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      actions={
        <EntityActionMenu
          entity={space}
          rights={await getActionRights(space)}
          contents={countContents({
            project: projects.length,
            object: objects.total,
          })}
        />
      }
      sections={{
        projects: {
          count: projects.length,
          actions: canCreate && !space.frozenForProjects && (
            <NewEntityButton kind="PROJECT" place={space} />
          ),
          content: <EntityTable rows={projects} />,
        },
        // Rare, so an empty section would only be noise.
        objects:
          objects.total > 0
            ? {
                title: "Objects without project",
                count: objects.total,
                content: (
                  <EntityListTable
                    list={{
                      kind: "OBJECT",
                      place: { kind: space.kind, id: space.permId },
                    }}
                    firstPage={objects}
                  />
                ),
              }
            : undefined,
        // openBIS 20.10 tells it only to administrators.
        access: access
          ? {
              count: access.roles.length,
              actions: access.canManage && (
                <AddRoleButton
                  choices={access.choices}
                  places={access.places}
                />
              ),
              content: (
                <RoleTable
                  roles={access.roles}
                  canManage={access.canManage}
                  currentUserId={access.currentUserId}
                />
              ),
            }
          : undefined,
      }}
    />
  );
}
