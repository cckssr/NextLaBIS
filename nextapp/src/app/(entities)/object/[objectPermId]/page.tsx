import { Group, Text, Title } from "@mantine/core";
import { notFound } from "next/navigation";

import { EntityPageLayout } from "@/components/entities/EntityPageLayout.server";
import { ObjectEditProvider } from "@/components/objects/ObjectEditProvider.client";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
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
          <Group justify="space-between" align="flex-start">
            <div>
              <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
                {object.code}
              </Title>
              <Text size="sm" c="dimmed">
                {object.objectType}
              </Text>
            </div>
            {assignments.length > 0 && <EntityEditButton />}
          </Group>
        }
        sections={{
          properties: {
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
