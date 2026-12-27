import type { ReactNode } from "react";

import type { EntitySectionIdOf } from "@/lib/entities/entitySections";
import type { PropertiesOverview } from "@/lib/entities/model";
import type {
  OpenbisCollectionDetail,
  OpenbisDatasetDetail,
  OpenbisObjectDetail,
} from "@/lib/model/OpenBISModel";
import { propertySectionLinks } from "@/lib/properties/form/formSections";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityHeader } from "./EntityHeader.client";
import { EntityIdentification } from "./EntityIdentification.client";
import { EntityPageEditProvider } from "./EntityPageEditProvider.client";
import {
  EntityPageLayout,
  type EntityPageSection,
} from "./EntityPageLayout.server";
import { EntityStickyHeader } from "./EntityStickyHeader.client";

/** Starts the anchors of the property sections, e.g. `#properties-storage`. */
const PROPERTIES_ANCHOR = "properties";

type EditableEntityDetail =
  OpenbisCollectionDetail | OpenbisObjectDetail | OpenbisDatasetDetail;

export interface EditableEntityPageProps<E extends EditableEntityDetail> {
  entity: E;
  /** Name from the properties (`getEntityName`), as in `EntityHeader`. */
  name: string | null;
  /** What the *Properties* section needs besides the entity. */
  properties: PropertiesOverview;
  /**
   * Whether the user can edit the entity. Without it, the page has no *Edit*.
   * @default true
   */
  canEdit?: boolean;
  breadcrumbs: ReactNode;
  /** What can be done with the entity as a whole, in the header. */
  actions?: ReactNode;
  /**
   * The sections besides *Properties*, by id. A section that does not apply
   * to this entity is left out.
   */
  sections: Partial<
    Record<
      Exclude<EntitySectionIdOf<E["kind"]>, "properties">,
      EntityPageSection
    >
  >;
}

/**
 * Page of an entity kind that has properties and can be edited: a
 * collection, an object, or a dataset. Adds the headers, the identification,
 * the edit mode, and the *Properties* section to
 * [Entities/Page/EntityPageLayout](?path=/docs/entities-page-entitypagelayout--docs),
 * so that a route only adds what is special about its kind. Spaces and
 * projects have no properties and use the layout directly.
 */
export function EditableEntityPage<E extends EditableEntityDetail>({
  entity,
  name,
  properties: { assignments, referenceObjects, draftKey },
  canEdit = true,
  breadcrumbs,
  actions,
  sections,
}: EditableEntityPageProps<E>) {
  // A type without properties can leave nothing to edit.
  const hasEdit =
    canEdit &&
    (assignments.length > 0 ||
      Object.values<EntityPageSection | undefined>(sections).some(
        (section) => section?.editable,
      ));

  return (
    <EntityPageEditProvider entity={entity}>
      <EntityPageLayout<EditableEntityDetail["kind"]>
        kind={entity.kind}
        breadcrumbs={breadcrumbs}
        header={<EntityHeader entity={entity} name={name} actions={actions} />}
        stickyHeader={
          <EntityStickyHeader
            entity={entity}
            name={name}
            actions={hasEdit && <EntityEditButton secondary />}
          />
        }
        identification={<EntityIdentification entity={entity} />}
        sections={{
          ...sections,
          properties: {
            actions: hasEdit && <EntityEditButton />,
            content: (
              <EntityPropertyFields
                assignments={assignments}
                properties={entity.properties}
                objects={referenceObjects}
                draftKey={draftKey}
                anchorPrefix={PROPERTIES_ANCHOR}
              />
            ),
            headings: propertySectionLinks(
              PROPERTIES_ANCHOR,
              assignments,
              entity.properties,
            ),
          },
        }}
      />
    </EntityPageEditProvider>
  );
}
