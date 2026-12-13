import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Stack, Title, Text } from "@mantine/core";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";

/**
 * Props for the DatasetPage component.
 *
 * @param params - The route parameters containing the datasetPermId.
 */
export interface DatasetPageProps {
  params: Promise<{ datasetPermId: OpenbisPermId }>;
}
/**
 * Overview page for a specific dataset.
 */
export default async function DatasetPage({ params }: DatasetPageProps) {
  const { datasetPermId } = await params;
  const crumbs = await getBreadcrumbs("DATASET", datasetPermId);

  return (
    <Stack>
      <Breadcrumbs crumbs={crumbs} />
      <Title order={2}>Dataset: {datasetPermId}</Title>
      <Text c="dimmed">Dataset details will be displayed here.</Text>
    </Stack>
  );
}
