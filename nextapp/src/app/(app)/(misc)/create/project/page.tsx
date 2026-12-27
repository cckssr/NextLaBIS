import type { Metadata } from "next";

import { NewProjectForm } from "@/components/entities/create/NewProjectForm.client";
import { createProject } from "@/lib/projects/createProject";
import { getNewProject } from "@/lib/projects/getNewProject";
import { firstParam } from "@/lib/utils/firstParam";

export const metadata: Metadata = { title: "New project" };

/** What `newEntityHref` writes for a project. */
export interface NewProjectPageProps {
  searchParams: Promise<{ in?: string | string[] }>;
}

/** Page for a new project. */
export default async function NewProjectPage({
  searchParams,
}: NewProjectPageProps) {
  const spaceId = firstParam((await searchParams).in);
  return (
    <NewProjectForm
      key={spaceId}
      newProject={await getNewProject(spaceId)}
      onCreate={createProject}
    />
  );
}
