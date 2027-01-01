import { Divider, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

import type {
  EntityHistory,
  HistoryKind,
  HistoryView,
} from "@/lib/history/model";
import { HistoryFilters } from "./HistoryFilters.client";
import { EntitySubpageHeader } from "../page/EntitySubpageHeader.client";
import { HistoryTimeline } from "./HistoryTimeline.client";

export interface EntityHistoryPageProps {
  history: EntityHistory;
  /** The filters with which it was loaded. */
  view: HistoryView;
  breadcrumbs: ReactNode;
}

const NOT_RECORDED: Record<HistoryKind, string> = {
  PROJECT: "openBIS does not record changes of the description or freezing.",
  COLLECTION: "openBIS does not record freezing, tags, or files.",
  OBJECT: "openBIS does not record freezing, tags, or files.",
  DATASET: "openBIS does not record freezing or tags.",
};

/** Page with everything that changed in an entity, by whom, and when. */
export function EntityHistoryPage({
  history,
  view,
  breadcrumbs,
}: EntityHistoryPageProps) {
  const { kind, permId, code, name } = history;
  return (
    <Stack gap="md" maw={980}>
      {/* Where the entity is. */}
      {breadcrumbs}
      {/* What the page is, and the way back. */}
      <EntitySubpageHeader
        title="History"
        kind={kind}
        permId={permId}
        code={code}
        name={name}
      />
      {/* Which changes. */}
      <HistoryFilters history={history} view={view} />
      <Divider />
      {/* The changes by day. */}
      <HistoryTimeline history={history} view={view} />
      {/* What nobody will find here. */}
      <Text size="xs" c="dimmed">
        {`${NOT_RECORDED[kind]} Links to entities you cannot see are left out.`}
      </Text>
    </Stack>
  );
}
