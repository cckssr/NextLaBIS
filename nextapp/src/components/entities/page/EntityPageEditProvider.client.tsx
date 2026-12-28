"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type ReactNode } from "react";

import type { EntityPatch } from "@/lib/entities/entityPatch";
import { requestSave, type SaveAnyEntity } from "@/lib/entities/entityRequests";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { KeepEditModeContext } from "./keepEditModeContext";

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
 *
 * A newer version of the entity starts the edit mode over, unless it comes
 * from something outside of it, such as a comment (`KeepEditModeContext`).
 */
export function EntityPageEditProvider({
  entity,
  onSave = requestSave,
  children,
}: EntityPageEditProviderProps) {
  const router = useRouter();
  const [isReloading, startReloading] = useTransition();
  const [hasSaved, setHasSaved] = useState(false);

  const modified = entity.modificationDate.getTime();
  /** Newer versions that are the same for the edit mode as `base`. */
  const [kept, setKept] = useState({ base: modified, newer: [] as number[] });
  const version = kept.newer.includes(modified) ? kept.base : modified;
  const keepEditMode = useCallback(
    (newer: number) =>
      setKept((current) =>
        current.base === version
          ? { base: version, newer: [...current.newer, newer] }
          : { base: version, newer: [newer] },
      ),
    [version],
  );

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
      key={`${entity.permId}-${version}`}
      frozen={entity.frozen}
      reloading={isReloading}
      returnFocus={hasSaved}
      onSave={handleSave}
    >
      <KeepEditModeContext value={keepEditMode}>{children}</KeepEditModeContext>
    </EntityEditProvider>
  );
}
