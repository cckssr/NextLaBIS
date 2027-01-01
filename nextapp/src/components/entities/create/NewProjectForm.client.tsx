"use client";

import { Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import type { SaveEntity } from "@/lib/entities/entityPatch";
import type { CreateProject, NewProject } from "@/lib/projects/model";
import { requestCreation } from "@/lib/entities/entityRequests";
import { entityHref, toPlaceId } from "@/lib/utils/entityHref";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewEntityBackLink } from "./NewEntityBackLink.client";
import {
  NewEntityFields,
  type NewEntityIdentity,
} from "./NewEntityFields.client";
import { NewEntityKindNav } from "./NewEntityKindNav.client";
import { NewProjectDescription } from "./NewProjectDescription.client";
import { showCreated } from "./showCreated";

export interface NewProjectFormProps {
  /** Read once: give the form a `key` that changes with the space. */
  newProject: NewProject;
  /** Without it, the server creates the project. */
  onCreate?: CreateProject;
}

/**
 * Creates a project: its space, code, and description. Projects have no type
 * and no properties, so there is only this one step. Afterwards the page of
 * the project opens.
 */
const createOnServer: CreateProject = (data) =>
  requestCreation({ kind: "PROJECT", data });

export function NewProjectForm({
  newProject,
  onCreate = createOnServer,
}: NewProjectFormProps) {
  const { spaces, space } = newProject;
  const router = useRouter();
  const [initial] = useState<NewEntityIdentity>({
    placeId: space && toPlaceId(space),
    code: "",
  });
  const [identity, setIdentity] = useState(initial);
  const [description, setDescription] = useState("");
  const created = useRef<{ permId: string; code: string } | null>(null);

  const handleSave: SaveEntity = async () => {
    // `prepare` of the fields made sure that there is one.
    if (identity.placeId === null) return { ok: false };
    const result = await onCreate({
      placeId: identity.placeId,
      code: identity.code,
      description: description.trim() || undefined,
    });
    if (!result.ok) return result;
    created.current = { permId: result.permId, code: result.code };
    return { ok: true };
  };

  function handleSaved() {
    if (!created.current) return;
    showCreated(created.current.code);
    // Not a link, but nothing is unsaved any more.
    router.push(entityHref("PROJECT", created.current.permId));
    // Lists the browser has kept would miss it when the user goes back.
    router.refresh();
  }

  return (
    <EntityEditProvider
      initialMode="edit"
      onSave={handleSave}
      onSaved={handleSaved}
      saveLabel="Create"
    >
      <Stack gap="lg">
        {/* The way back, or what else can be created. */}
        {space ? (
          <NewEntityBackLink entity={space} />
        ) : (
          <NewEntityKindNav current="PROJECT" />
        )}
        {/* What is created. */}
        <Stack component="header" gap={4}>
          <Title order={1} size="h2">
            New project
          </Title>
          <Text size="sm" c="dimmed">
            A project groups the collections and objects of one topic.
          </Text>
        </Stack>
        {/* Space and code. */}
        <NewEntityFields
          kind="PROJECT"
          places={spaces}
          initial={initial}
          value={identity}
          onChange={setIdentity}
        />
        <NewProjectDescription value={description} onChange={setDescription} />
      </Stack>
    </EntityEditProvider>
  );
}
