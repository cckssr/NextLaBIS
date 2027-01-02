"use client";

import { Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { SaveEntity } from "@/lib/entities/entityPatch";
import type {
  EntityCreationResult,
  EntityPlace,
} from "@/lib/entities/newEntity";
import { entityHref, toPlaceId } from "@/lib/utils/entityHref";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewEntityDescription } from "./NewEntityDescription.client";
import {
  NewEntityFields,
  type NewEntityIdentity,
} from "./NewEntityFields.client";
import { showCreated } from "./showCreated";

export interface NewDescribedEntityFormProps {
  kind: "SPACE" | "PROJECT";
  /** The way back, or what else can be created. */
  navigation: ReactNode;
  /** What this kind is for. */
  hint: string;
  /** Places to choose from; not for spaces. */
  places?: readonly EntityPlace[];
  /** Chosen at the start. */
  place?: EntityPlace | null;
  /** More fields of this kind. */
  children?: ReactNode;
  onCreate: (
    creation: NewEntityIdentity & { description?: string },
  ) => Promise<EntityCreationResult>;
}

/**
 * What [NewSpaceForm](?path=/docs/entities-create-newspaceform--docs) and
 * [NewProjectForm](?path=/docs/entities-create-newprojectform--docs) have in
 * common. These kinds have no type and no properties, so there is only this
 * one step. Afterwards the page of the new entity opens.
 */
export function NewDescribedEntityForm({
  kind,
  navigation,
  hint,
  places,
  place = null,
  children,
  onCreate,
}: NewDescribedEntityFormProps) {
  const router = useRouter();
  const [initial] = useState<NewEntityIdentity>({
    placeId: place && toPlaceId(place),
    code: "",
  });
  const [identity, setIdentity] = useState(initial);
  const [description, setDescription] = useState("");
  const created = useRef<{ permId: string; code: string } | null>(null);

  const handleSave: SaveEntity = async () => {
    const result = await onCreate({
      ...identity,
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
    router.push(entityHref(kind, created.current.permId));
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
        {navigation}
        {/* What is created. */}
        <Stack component="header" gap={4}>
          <Title order={1} size="h2">
            New {ENTITY_KIND_LABELS[kind].toLowerCase()}
          </Title>
          <Text size="sm" c="dimmed">
            {hint}
          </Text>
        </Stack>
        {/* Place and code. */}
        <NewEntityFields
          kind={kind}
          places={places}
          initial={initial}
          value={identity}
          onChange={setIdentity}
        />
        {children}
        <NewEntityDescription value={description} onChange={setDescription} />
      </Stack>
    </EntityEditProvider>
  );
}
