import { Stack } from "@mantine/core";
import { notFound } from "next/navigation";
import { Header } from "@/components/spaces/Header.server";
import { MetadataPanel } from "@/components/spaces/MetadataPanel.server";
import { ProjectsTable } from "@/components/spaces/ProjectsTable.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getSpaceOverview } from "@/lib/spaces/getSpaceOverview";
import { formatUserName } from "@/lib/utils/userFunctions";

/**
 * Props for the SpaceOverviewPage component.
 *
 * @param params - The route parameters containing the spaceCode.
 */
export interface SpaceOverviewPageProps {
  params: Promise<{ spaceCode: string }>;
}

/**
 * Overview page for a specific space.
 */
export default async function SpaceOverviewPage({
  params,
}: SpaceOverviewPageProps) {
  const { spaceCode } = await params;

  const [spaceOverview, crumbs] = await Promise.all([
    getSpaceOverview(spaceCode),
    getBreadcrumbs("SPACE", spaceCode),
  ]);
  if (!spaceOverview) notFound();

  return (
    <Stack>
      <Breadcrumbs crumbs={crumbs} />
      <Header
        spaceName={spaceOverview.space.code}
        spaceDescription={spaceOverview.space.description ?? undefined}
      />
      <MetadataPanel
        registratedBy={formatUserName(spaceOverview.space.registratedBy)}
        modificationDate={spaceOverview.space.modificationDate}
        registrationDate={spaceOverview.space.registrationDate}
        numberOfProjects={spaceOverview.projects.length}
      />
      <ProjectsTable projects={spaceOverview.projects} />
    </Stack>
  );
}
