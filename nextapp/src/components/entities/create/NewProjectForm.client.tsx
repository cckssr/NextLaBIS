"use client";

import { requestCreation } from "@/lib/entities/entityRequests";
import type { CreateProject, NewProject } from "@/lib/projects/model";
import { NewDescribedEntityForm } from "./NewDescribedEntityForm.client";
import { NewEntityBackLink } from "./NewEntityBackLink.client";
import { NewEntityKindNav } from "./NewEntityKindNav.client";

export interface NewProjectFormProps {
  /** Read once: give the form a `key` that changes with the space. */
  newProject: NewProject;
  /** Whether to offer spaces as another kind. */
  canCreateSpace?: boolean;
  /** Without it, the server creates the project. */
  onCreate?: CreateProject;
}

const createOnServer: CreateProject = (data) =>
  requestCreation({ kind: "PROJECT", data });

/** Creates a project: its space, code, and description. */
export function NewProjectForm({
  newProject: { spaces, space },
  canCreateSpace = false,
  onCreate = createOnServer,
}: NewProjectFormProps) {
  return (
    <NewDescribedEntityForm
      kind="PROJECT"
      navigation={
        space ? (
          <NewEntityBackLink entity={space} />
        ) : (
          <NewEntityKindNav current="PROJECT" canCreateSpace={canCreateSpace} />
        )
      }
      hint="A project groups the collections and objects of one topic."
      places={spaces}
      place={space}
      onCreate={async ({ placeId, ...creation }) =>
        // The fields made sure that there is a place.
        placeId === null ? { ok: false } : onCreate({ placeId, ...creation })
      }
    />
  );
}
