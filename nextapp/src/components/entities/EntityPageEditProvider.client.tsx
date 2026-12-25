"use client";

import type { ReactNode } from "react";

import { saveCollection } from "../../lib/collections/saveCollection";
import type { SaveEntity } from "../../lib/entities/entityPatch";
import type {
  OpenbisCollection,
  OpenbisObject,
} from "../../lib/model/OpenBISModel";
import { saveObject } from "../../lib/objects/saveObject";
import { EntityEditProvider } from "../shared/EntityEdit/EntityEditProvider.client";

type EditableEntity = OpenbisCollection | OpenbisObject;

const SAVE: Record<
  EditableEntity["kind"],
  (permId: string, ...patch: Parameters<SaveEntity>) => ReturnType<SaveEntity>
> = {
  COLLECTION: saveCollection,
  OBJECT: saveObject,
};

export interface EntityPageEditProviderProps {
  entity: EditableEntity;
  children: ReactNode;
}

/**
 * Edit mode of an entity page: connects
 * [Shared/EntityEditProvider](?path=/docs/shared-entityeditprovider--docs)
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
