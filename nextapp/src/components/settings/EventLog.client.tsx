"use client";

import { Anchor, EmptyState, Group, Stack, Text, Title } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { TablePager } from "@/components/shared/SortableTable/TablePager.client";
import {
  EVENT_ACTION_LABELS,
  EVENT_PAGE_SIZE,
  eventLogHref,
  isFiltered,
  type EventLogQuery,
} from "@/lib/events/eventLog";
import type { EventLogPageData, LoggedEvent } from "@/lib/events/model";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import type { LoadFilterChoices } from "@/lib/search/model";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { EventDetailsDialog } from "./EventDetailsDialog.client";
import { EventLogFilter } from "./EventLogFilter.client";

export interface EventLogProps {
  /** `null` for other users than administrators of the server. */
  log: EventLogPageData | null;
  /** By default the server loads the users to choose from. */
  onLoadUsers?: LoadFilterChoices;
}

/**
 * What was deleted for good or frozen on the server. The filters are in the
 * address; the server finds, sorts, and sends the events page by page.
 */
export function EventLog({ log, onLoadUsers }: EventLogProps) {
  if (!log)
    return (
      <EmptyState>
        <EmptyState.Indicator>
          <IconLock stroke={1.5} aria-hidden />
        </EmptyState.Indicator>
        <EmptyState.Title order={1}>Log</EmptyState.Title>
        <EmptyState.Description>
          Only administrators of the server can see what was deleted and frozen.
        </EmptyState.Description>
      </EmptyState>
    );
  return <EventLogTable {...log} onLoadUsers={onLoadUsers} />;
}

/** Long paths and reasons break, so that the table fits beside the navigation. */
const Wrapped = ({ children }: { children: string }) => (
  <Text size="sm" style={{ overflowWrap: "anywhere" }}>
    {children}
  </Text>
);

function EventLogTable({
  query,
  events,
  total,
  onLoadUsers,
}: EventLogPageData & Pick<EventLogProps, "onLoadUsers">) {
  const router = useRouter();
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const [isLoading, startLoading] = useTransition();
  /** What is being loaded: another change must not undo the last one. */
  const [wanted, setWanted] = useOptimistic(query);
  /** Stays while the dialog closes. */
  const [chosen, setChosen] = useState<LoggedEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  function change(patch: Partial<EventLogQuery>) {
    startLoading(() => {
      // Other events start on their first page.
      const next = { ...wanted, timeZone, page: 1, ...patch };
      setWanted(next);
      router.replace(eventLogHref(next), { scroll: patch.page !== undefined });
    });
  }

  const columns: ColumnDef[] = [
    { key: "date", label: "Date", displayKey: "dateText", minWidth: 170 },
    { key: "action", label: "Event", sortable: false, minWidth: 90 },
    { key: "kind", label: "Kind", sortable: false, minWidth: 110 },
    {
      key: "code",
      label: "Code",
      sortable: false,
      minWidth: 150,
      render: (row) => (
        <Anchor
          component="button"
          type="button"
          size="sm"
          ta="left"
          style={{ overflowWrap: "anywhere" }}
          onClick={() => {
            setChosen(events.find(({ id }) => id === row.id) ?? null);
            setIsOpen(true);
          }}
        >
          {row.code}
        </Anchor>
      ),
    },
    {
      key: "place",
      label: "Place",
      sortable: false,
      minWidth: 150,
      render: (row) => <Wrapped>{String(row.place)}</Wrapped>,
    },
    { key: "user", label: "User", sortable: false, minWidth: 90 },
    {
      key: "reason",
      label: "Reason",
      sortable: false,
      minWidth: 150,
      render: (row) => <Wrapped>{String(row.reason)}</Wrapped>,
    },
  ];

  const rows = events.map((event) => ({
    id: event.id,
    date: event.date.toISOString(),
    dateText: formatInstantForDisplay(event.date, locale, timeZone),
    action: EVENT_ACTION_LABELS[event.action],
    kind: event.kindLabel,
    code: event.code,
    place: event.place,
    user: formatUserName(event.user),
    reason: event.reason ?? "",
  }));

  return (
    <Stack gap="md">
      {/* What the list holds, and what it does not. */}
      <Stack gap={4}>
        <Title order={1} size="h2">
          Log
        </Title>
        <Text size="sm" c="dimmed">
          What was deleted for good or frozen. Neither can be undone. openBIS
          usually adds new entries every 15 minutes.
        </Text>
      </Stack>
      {/* Which events are shown. */}
      <EventLogFilter
        query={wanted}
        onChange={change}
        onLoadUsers={onLoadUsers}
      />
      <div>
        <SortableTable
          data={rows}
          columns={columns}
          rowKey="id"
          showSearch={false}
          server={{
            sorting: { key: "date", descending: !query.isOldestFirst },
            onSort: ({ descending }) => change({ isOldestFirst: !descending }),
            onSearch: () => {},
            foundCount: total,
          }}
          emptyMessage={
            total > 0
              ? "No more events"
              : isFiltered(query)
                ? "No event matches the filters"
                : "Nothing was deleted for good or frozen yet"
          }
          aria-busy={isLoading}
          opacity={isLoading ? 0.5 : undefined}
        />
        {/* How many there are, and the way to the others. */}
        {total > EVENT_PAGE_SIZE ? (
          <TablePager
            page={query.page}
            pageSize={EVENT_PAGE_SIZE}
            total={total}
            onPage={(page) => change({ page })}
          />
        ) : (
          <Group mt="xs">
            <Text size="sm" c="dimmed" role="status">
              {formatCount(total, "event")}
            </Text>
          </Group>
        )}
      </div>
      {/* Everything the server knows about one of them. */}
      <EventDetailsDialog
        event={chosen}
        opened={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </Stack>
  );
}
