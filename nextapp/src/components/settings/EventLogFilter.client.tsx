"use client";

import { Group, Loader, Select, TextInput } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { useDebouncedCallback } from "@mantine/hooks";
import { IconCalendar, IconSearch } from "@tabler/icons-react";
import { useState } from "react";

import {
  EVENT_ACTION_LABELS,
  EVENT_ACTIONS,
  EVENT_KIND_LABELS,
  EVENT_KINDS,
  type EventLogQuery,
} from "@/lib/events/eventLog";
import { formatDateForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import type { LoadFilterChoices } from "@/lib/search/model";
import type { FilterChoice } from "@/lib/search/searchFilters";
import { requestFilterChoices } from "@/lib/search/searchRequests";

export interface EventLogFilterProps {
  query: EventLogQuery;
  onChange: (patch: Partial<EventLogQuery>) => void;
  /** By default the server does it, when the list opens. */
  onLoadUsers?: LoadFilterChoices;
}

/** Fields above the log that say which events it shows. */
export function EventLogFilter({
  query,
  onChange,
  onLoadUsers = requestFilterChoices,
}: EventLogFilterProps) {
  const locale = useDisplayLocale();
  const [text, setText] = useState(query.text);
  const [users, setUsers] = useState<FilterChoice[] | "loading" | "failed">();
  /** The first day of a new range, until the last one is chosen, too. */
  const [firstDay, setFirstDay] = useState<string | null>(null);
  const sendText = useDebouncedCallback(
    (value: string) => onChange({ text: value.trim() }),
    { delay: 400, flushOnUnmount: false },
  );

  async function loadUsers() {
    if (Array.isArray(users) || users === "loading") return;
    setUsers("loading");
    setUsers(await onLoadUsers("persons").catch(() => "failed" as const));
  }

  const choices = Array.isArray(users) ? users : [];
  // One who is chosen can be missing in the list.
  const userData =
    !query.user || choices.some(({ value }) => value === query.user)
      ? choices
      : [{ value: query.user, label: query.user }, ...choices];

  return (
    <Group gap="sm">
      {/* Text that an event contains. */}
      <TextInput
        type="search"
        aria-label="Filter"
        placeholder="permId, place, or reason"
        leftSection={<IconSearch size={16} aria-hidden />}
        value={text}
        onChange={(event) => {
          setText(event.currentTarget.value);
          sendText(event.currentTarget.value);
        }}
        flex="1 1 200px"
      />
      {/* What happened. */}
      <Select
        aria-label="Event"
        placeholder="All events"
        data={EVENT_ACTIONS.map((value) => ({
          value,
          label: EVENT_ACTION_LABELS[value],
        }))}
        value={query.action}
        onChange={(action) => onChange({ action })}
        clearable
        w={130}
      />
      {/* To what. */}
      <Select
        aria-label="Kind"
        placeholder="All kinds"
        data={EVENT_KINDS.map((value) => ({
          value,
          label: EVENT_KIND_LABELS[value],
        }))}
        value={query.kind}
        onChange={(kind) => onChange({ kind })}
        clearable
        w={140}
      />
      {/* By whom. */}
      <Select
        aria-label="User"
        placeholder="All users"
        data={userData}
        value={query.user || null}
        onChange={(user) => onChange({ user: user ?? "" })}
        onDropdownOpen={loadUsers}
        nothingFoundMessage={
          users === "failed"
            ? "The users could not be loaded"
            : users === "loading"
              ? "Loading…"
              : "No such user"
        }
        rightSection={users === "loading" ? <Loader size="xs" /> : undefined}
        searchable
        clearable
        w={150}
      />
      {/* When. */}
      <DatePickerInput
        type="range"
        aria-label="Days"
        placeholder="All days"
        leftSection={<IconCalendar size={16} aria-hidden />}
        value={firstDay ? [firstDay, null] : [query.from, query.to]}
        onChange={([from, to]) => {
          const isComplete = to !== null || from === null;
          setFirstDay(isComplete ? null : from);
          if (isComplete) onChange({ from, to });
        }}
        valueFormatter={({ date }) =>
          [date]
            .flat()
            .flatMap((day) =>
              day ? formatDateForDisplay(String(day), locale) : [],
            )
            .join(" – ")
        }
        allowSingleDateInRange
        clearable
        flex="0 1 240px"
      />
    </Group>
  );
}
