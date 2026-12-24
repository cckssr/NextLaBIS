"use client";

import { Group } from "@mantine/core";

import type { SaveProperties } from "../../../lib/properties/propertySave";
import { EntityEditButton } from "../../shared/EntityEdit/EntityEditButton.client";
import {
  EntityEditProvider,
  type EntityEditProviderProps,
} from "../../shared/EntityEdit/EntityEditProvider.client";
import {
  EntityPropertyFields,
  type EntityPropertyFieldsProps,
} from "./EntityPropertyFields.client";

export interface EntityPropertyFormProps
  extends
    EntityPropertyFieldsProps,
    Pick<EntityEditProviderProps, "initialMode" | "frozen"> {
  /** Receives only the changed properties, `null` to unset one. */
  onSave: SaveProperties;
}

/**
 * The properties of an entity as a form of its own, e.g. to create an entity
 * or in a drawer ([#221](https://github.com/cckssr/NextLaBIS/issues/221)).
 * On an entity page, where other parts are saved with them, use
 * [Properties/EntityPropertyFields](?path=/docs/properties-entitypropertyfields--docs)
 * instead.
 */
export function EntityPropertyForm({
  onSave,
  initialMode,
  frozen,
  ...fields
}: EntityPropertyFormProps) {
  return (
    <EntityEditProvider
      initialMode={initialMode}
      frozen={frozen}
      onSave={({ properties = {} }) => onSave(properties)}
    >
      {fields.assignments.length > 0 && (
        <Group justify="flex-end">
          <EntityEditButton />
        </Group>
      )}
      <EntityPropertyFields {...fields} />
    </EntityEditProvider>
  );
}
