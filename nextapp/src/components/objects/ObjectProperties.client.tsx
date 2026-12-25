"use client";

import type { ObjectOverview } from "../../lib/objects/model";
import { saveObjectProperties } from "../../lib/objects/saveObjectProperties";
import { EntityPropertyForm } from "../properties/form/EntityPropertyForm.client";

export interface ObjectPropertiesProps {
  overview: ObjectOverview;
  /** Passed to the form, for links to the property sections. */
  anchorPrefix?: string;
}

/**
 * Properties of an object on its page: connects the entity form
 * ([Properties/EntityPropertyForm](?path=/docs/properties-entitypropertyform--docs))
 * to `saveObjectProperties`.
 */
export function ObjectProperties({
  overview,
  anchorPrefix,
}: ObjectPropertiesProps) {
  const { object, assignments, referenceObjects, draftKey } = overview;
  return (
    <EntityPropertyForm
      // Start over for another object or a newer version of this one.
      key={`${object.permId}-${object.modificationDate.getTime()}`}
      assignments={assignments}
      properties={object.properties}
      objects={referenceObjects}
      frozen={object.frozen}
      draftKey={draftKey}
      anchorPrefix={anchorPrefix}
      onSave={(patch) => saveObjectProperties(object.permId, patch)}
    />
  );
}
