import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Stack, Title, Text } from "@mantine/core";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";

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
  const crumbs = await getBreadcrumbs("OBJECT", objectPermId);

  return (
    <Stack>
      <Breadcrumbs crumbs={crumbs} />
      <Title order={2}>Object: {objectPermId}</Title>
      <Text c="dimmed">Object details will be displayed here.</Text>
    </Stack>
  );
}
