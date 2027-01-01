"use client";

import { useMemo, useRef } from "react";

import {
  EntityEditContext,
  type EntityEditContextValue,
} from "@/components/shared/EntityEdit/entityEditContext";
import type { PropertyAssignment } from "@/lib/properties/model";
import type { SearchObjects } from "@/lib/objects/model";
import { EntityPropertyFields } from "./EntityPropertyFields.client";

export interface PropertyFormPreviewProps {
  /** Keep the reference stable, or the fields lose their input. */
  assignments: readonly PropertyAssignment[];
  /** Finds objects for OBJECT properties; by default the server does. */
  onSearchObjects?: SearchObjects;
}

const noop = () => {};
const NO_VALUES = {};
const NO_OBJECTS: never[] = [];

/**
 * The form for a new entity of a type, to try out. The fields work as in
 * [Properties/Form/EntityPropertyFields](?path=/docs/properties-form-entitypropertyfields--docs),
 * but nothing can be saved, and leaving asks nothing.
 */
export function PropertyFormPreview({
  assignments,
  onSearchObjects,
}: PropertyFormPreviewProps) {
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const edit = useMemo<EntityEditContextValue>(
    () => ({
      mode: "edit",
      frozen: false,
      saving: false,
      locked: false,
      reloading: false,
      resume: false,
      startEditing: noop,
      parents: null,
      editButtonRef,
      reportPart: noop,
      removePart: noop,
    }),
    [],
  );
  return (
    <EntityEditContext.Provider value={edit}>
      <EntityPropertyFields
        assignments={assignments}
        properties={NO_VALUES}
        objects={NO_OBJECTS}
        onSearchObjects={onSearchObjects}
        isNew
      />
    </EntityEditContext.Provider>
  );
}
