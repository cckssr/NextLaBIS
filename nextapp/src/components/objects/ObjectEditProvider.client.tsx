"use client";

import type { ReactNode } from "react";

import type { OpenbisObject } from "../../lib/model/OpenBISModel";
import { saveObject } from "../../lib/objects/saveObject";
import { EntityEditProvider } from "../shared/EntityEdit/EntityEditProvider.client";

export interface ObjectEditProviderProps {
  object: OpenbisObject;
  children: ReactNode;
}

/**
 * Edit mode of an object page: connects
 * [Shared/EntityEditProvider](?path=/docs/shared-entityeditprovider--docs)
 * to `saveObject`.
 */
export function ObjectEditProvider({
  object,
  children,
}: ObjectEditProviderProps) {
  return (
    <EntityEditProvider
      // Start over for another object or a newer version of this one.
      key={`${object.permId}-${object.modificationDate.getTime()}`}
      frozen={object.frozen}
      onSave={(patch) => saveObject(object.permId, patch)}
    >
      {children}
    </EntityEditProvider>
  );
}
