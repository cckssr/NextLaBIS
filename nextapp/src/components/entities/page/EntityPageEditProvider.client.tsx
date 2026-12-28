"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import type { EntityPatch } from "@/lib/entities/entityPatch";
import { requestSave, type SaveAnyEntity } from "@/lib/entities/entityRequests";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";

export interface EntityPageEditProviderProps {
  entity: OpenbisEntity;
  /** Saves the changes; without it, the server does. */
  onSave?: SaveAnyEntity;
  children: ReactNode;
}

/**
 * Edit mode of an entity page: connects
 * [Shared/EntityEdit/EntityEditProvider](?path=/docs/shared-entityedit-entityeditprovider--docs)
 * to the server. After saving, the page is loaded again, because a new value
 * can also change the title, *Modified*, and computed properties. Until then,
 * *Edit* waits.
 */
export function EntityPageEditProvider({
  entity,
  onSave = requestSave,
  children,
}: EntityPageEditProviderProps) {
  const router = useRouter();
  const [isReloading, startReloading] = useTransition();
  const [hasSaved, setHasSaved] = useState(false);

  async function handleSave(patch: EntityPatch) {
    const result = await onSave(entity.kind, entity.permId, patch);
    if (result.ok) {
      setHasSaved(true);
      startReloading(() => router.refresh());
    }
    return result;
  }

  return (
    <EntityEditProvider
      // Start over for another entity or a newer version of this one.
      key={`${entity.permId}-${entity.modificationDate.getTime()}`}
      frozen={entity.frozen}
      reloading={isReloading}
      returnFocus={hasSaved}
      onSave={handleSave}
    >
      {children}
    </EntityEditProvider>
  );
}
