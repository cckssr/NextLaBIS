"use client";

import { Group, Title } from "@mantine/core";

import type { SaveProperties } from "@/lib/properties/form/propertySave";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import {
  EntityEditProvider,
  type EntityEditProviderProps,
} from "@/components/shared/EntityEdit/EntityEditProvider.client";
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
 * [Properties/Form/EntityPropertyFields](?path=/docs/properties-form-entitypropertyfields--docs)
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
      {/* As high as the button, so nothing moves when editing starts. */}
      <Group justify="space-between" gap="sm" mih={36}>
        <Title order={2} size="h3">
          Properties
        </Title>
        {fields.assignments.length > 0 && <EntityEditButton />}
      </Group>
      {/* All properties, and the notice about an earlier draft. */}
      <EntityPropertyFields {...fields} />
    </EntityEditProvider>
  );
}
