import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityHeader } from "@/components/entities/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/EntityIdentification.client";
import { EntityPageLayout } from "@/components/entities/EntityPageLayout.server";
import { ObjectEditProvider } from "@/components/objects/ObjectEditProvider.client";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getEntityName } from "@/lib/entities/getEntityName";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";
import {
  groupBySection,
  propertySectionId,
} from "@/lib/properties/formSections";

/**
 * Props for the ObjectPage component.
 *
 * @param params - The route parameters containing the objectPermId.
 */
export interface ObjectPageProps {
  params: Promise<{ objectPermId: OpenbisPermId }>;
}

/** The browser tab shows the name, or the code without one. */
export async function generateMetadata({
  params,
}: ObjectPageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  const overview = await getObjectOverview(objectPermId);
  if (!overview) return {};
  const { object, assignments } = overview;
  return {
    title: getEntityName(assignments, object.properties) ?? object.code,
  };
}

/**
 * Overview page for a specific object.
 */
export default async function ObjectPage({ params }: ObjectPageProps) {
  const { objectPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getObjectOverview(objectPermId),
    getBreadcrumbs("OBJECT", objectPermId),
  ]);
  if (!overview) notFound();

  const { object, assignments, referenceObjects, draftKey } = overview;

  return (
    <ObjectEditProvider object={object}>
      <EntityPageLayout
        kind="OBJECT"
        breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
        header={
          <EntityHeader
            entity={object}
            name={getEntityName(assignments, object.properties)}
          />
        }
        identification={<EntityIdentification entity={object} />}
        sections={{
          properties: {
            actions: assignments.length > 0 && <EntityEditButton />,
            content: (
              <EntityPropertyFields
                assignments={assignments}
                properties={object.properties}
                objects={referenceObjects}
                draftKey={draftKey}
                anchorPrefix="properties"
              />
            ),
            headings: groupBySection(assignments).flatMap(({ title }) =>
              title === null
                ? []
                : [{ id: propertySectionId("properties", title), title }],
            ),
          },
        }}
      />
    </ObjectEditProvider>
  );
}
