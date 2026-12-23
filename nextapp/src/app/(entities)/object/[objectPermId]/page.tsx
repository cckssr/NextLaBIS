import { Stack, Text, Title } from "@mantine/core";
import { notFound } from "next/navigation";

import { ObjectProperties } from "@/components/objects/ObjectProperties.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";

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

  return (
    <Stack>
      <Breadcrumbs crumbs={crumbs} />
      <div>
        <Title order={2} style={{ overflowWrap: "anywhere" }}>
          {overview.object.code}
        </Title>
        <Text size="sm" c="dimmed">
          {overview.object.objectType}
        </Text>
      </div>
      <ObjectProperties overview={overview} />
    </Stack>
  );
}
