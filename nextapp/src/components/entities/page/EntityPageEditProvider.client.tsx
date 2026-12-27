"use client";

import type { ReactNode } from "react";

import { saveCollection } from "@/lib/collections/saveCollection";
import { saveDataset } from "@/lib/datasets/saveDataset";
import type { SaveEntity } from "@/lib/entities/entityPatch";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { saveObject } from "@/lib/objects/saveObject";
import { saveProject } from "@/lib/projects/saveProject";
import { saveSpace } from "@/lib/spaces/saveSpace";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";

const SAVE: Record<
  OpenbisEntity["kind"],
  (permId: string, ...patch: Parameters<SaveEntity>) => ReturnType<SaveEntity>
> = {
  SPACE: saveSpace,
  PROJECT: saveProject,
  COLLECTION: saveCollection,
  OBJECT: saveObject,
  DATASET: saveDataset,
};

export interface EntityPageEditProviderProps {
  entity: OpenbisEntity;
  children: ReactNode;
}

/**
 * Edit mode of an entity page: connects
 * [Shared/EntityEdit/EntityEditProvider](?path=/docs/shared-entityedit-entityeditprovider--docs)
 * to the save function of the entity kind.
 */
export function EntityPageEditProvider({
  entity,
  children,
}: EntityPageEditProviderProps) {
  return (
    <EntityEditProvider
      // Start over for another entity or a newer version of this one.
      key={`${entity.permId}-${entity.modificationDate.getTime()}`}
      frozen={entity.frozen}
      onSave={(patch) => SAVE[entity.kind](entity.permId, patch)}
    >
      {children}
    </EntityEditProvider>
  );
}
