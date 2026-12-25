import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityHeader } from "@/components/entities/page/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/page/EntityIdentification.client";
import { EntityPageEditProvider } from "@/components/entities/page/EntityPageEditProvider.client";
import { EntityPageLayout } from "@/components/entities/page/EntityPageLayout.server";
import { EntityStickyHeader } from "@/components/entities/page/EntityStickyHeader.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getEntityName } from "@/lib/entities/getEntityName";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";
import { propertySectionLinks } from "@/lib/properties/form/formSections";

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
  const { parents, children, container, components, datasets, files } =
    overview;

  const name = getEntityName(assignments, object.properties);

  return (
    <EntityPageEditProvider entity={object}>
      <EntityPageLayout
        kind="OBJECT"
        breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
        header={<EntityHeader entity={object} name={name} />}
        stickyHeader={
          <EntityStickyHeader
            entity={object}
            name={name}
            actions={assignments.length > 0 && <EntityEditButton secondary />}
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
            headings: propertySectionLinks(
              "properties",
              assignments,
              object.properties,
            ),
          },
          parents: {
            count: parents.length,
            content: <EntityTable rows={parents} />,
          },
          children: {
            count: children.length,
            content: <EntityTable rows={children} />,
          },
          // Most objects have neither, so empty sections would only be noise.
          container: container
            ? { content: <EntityTable rows={[container]} /> }
            : undefined,
          components:
            components.length > 0
              ? {
                  count: components.length,
                  content: <EntityTable rows={components} />,
                }
              : undefined,
          datasets: {
            count: datasets.length,
            content: <EntityTable rows={datasets} />,
          },
          files: files
            ? {
                count: files.length,
                content: <FileTable files={files} />,
              }
            : undefined,
        }}
      />
    </EntityPageEditProvider>
  );
}
