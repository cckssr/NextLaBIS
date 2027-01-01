import type { ReactNode } from "react";

import type { EntitySectionIdOf } from "@/lib/entities/entitySections";
import type { OpenbisProject, OpenbisSpace } from "@/lib/model/OpenBISModel";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityDescription } from "./EntityDescription.client";
import { EntityHeader } from "./EntityHeader.client";
import { EntityIdentification } from "./EntityIdentification.client";
import { EntityPageEditProvider } from "./EntityPageEditProvider.client";
import {
  EntityPageLayout,
  type EntityPageSection,
} from "./EntityPageLayout.server";
import { EntityStickyHeader } from "./EntityStickyHeader.client";

type DescribedEntity = OpenbisSpace | OpenbisProject;

export interface DescribedEntityPageProps<E extends DescribedEntity> {
  entity: E;
  /** Key of the local draft of unsaved changes; not needed without *Edit*. */
  draftKey?: string;
  /**
   * Whether the user can edit the entity. Without it, the page has no *Edit*.
   * @default true
   */
  canEdit?: boolean;
  breadcrumbs: ReactNode;
  /** What else can be done with the entity as a whole, next to *Edit*. */
  actions?: ReactNode;
  /**
   * The sections besides *Description*, by id. A section that does not apply
   * to this entity is left out.
   */
  sections: Partial<
    Record<
      Exclude<EntitySectionIdOf<E["kind"]>, "description">,
      EntityPageSection
    >
  >;
}

/**
 * Page of an entity kind that has a description instead of properties: a
 * space or a project. The counterpart of
 * [Entities/Page/EditableEntityPage](?path=/docs/entities-page-editableentitypage--docs).
 */
export function DescribedEntityPage<E extends DescribedEntity>({
  entity,
  draftKey,
  canEdit = true,
  breadcrumbs,
  actions,
  sections,
}: DescribedEntityPageProps<E>) {
  return (
    <EntityPageEditProvider entity={entity}>
      <EntityPageLayout<DescribedEntity["kind"]>
        kind={entity.kind}
        breadcrumbs={breadcrumbs}
        header={
          <EntityHeader
            entity={entity}
            actions={
              <>
                {/* A frozen entity has a badge that says why there is none. */}
                {canEdit && !entity.frozen && <EntityEditButton />}
                {actions}
              </>
            }
          />
        }
        stickyHeader={
          <EntityStickyHeader
            entity={entity}
            actions={canEdit && <EntityEditButton secondary />}
          />
        }
        identification={<EntityIdentification entity={entity} />}
        sections={{
          ...sections,
          description: {
            content: (
              <EntityDescription
                description={entity.description}
                // The heading of a section has the id of the section.
                labelledBy="description"
                draftKey={draftKey}
              />
            ),
          },
        }}
      />
    </EntityPageEditProvider>
  );
}
