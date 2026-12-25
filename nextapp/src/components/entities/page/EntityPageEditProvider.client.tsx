"use client";

import type { ReactNode } from "react";

import { saveCollection } from "@/lib/collections/saveCollection";
import { saveDataset } from "@/lib/datasets/saveDataset";
import type { SaveEntity } from "@/lib/entities/entityPatch";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";
import { saveObject } from "@/lib/objects/saveObject";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";

/** An entity of a kind that has properties. */
export type EditableEntity = OpenbisCollection | OpenbisObject | OpenbisDataset;

const SAVE: Record<
  EditableEntity["kind"],
  (permId: string, ...patch: Parameters<SaveEntity>) => ReturnType<SaveEntity>
> = {
  COLLECTION: saveCollection,
  OBJECT: saveObject,
  DATASET: saveDataset,
};

export interface EntityPageEditProviderProps {
  entity: EditableEntity;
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
