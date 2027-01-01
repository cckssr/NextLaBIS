"use client";

import { Badge, Button, Group, Stack, Text, Tooltip } from "@mantine/core";
import { IconEye, IconInfoCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useId, useState } from "react";

import type {
  EntityHistory,
  HistoryChange,
  HistoryItem,
  HistorySave,
} from "@/lib/history/model";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { HistoryChanges } from "./HistoryChanges.client";

export interface HistoryEntryProps extends Pick<
  EntityHistory,
  "assignments" | "names"
> {
  item: HistoryItem;
  /** Nothing changed since. @default false */
  isCurrent?: boolean;
  /**
   * Shows what the entity was registered with at once, for the history of a
   * single property.
   * @default false
   */
  showRegistered?: boolean;
  /** The page of the state after the item (`stateHref`). */
  stateHref?: string;
}

/** The time of day; the date is in the heading above, unless there are two. */
function SaveTime({ time, since = time }: { time: number; since?: number }) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const timeOf = (instant: number) =>
    new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone }).format(
      instant,
    );
  const dayOf = (instant: number) =>
    formatDay(new Date(instant), locale, timeZone);
  const end = timeOf(time);
  const start =
    dayOf(since) === dayOf(time)
      ? timeOf(since)
      : `${dayOf(since)}, ${timeOf(since)}`;
  const date = new Date(time);
  return (
    <Text
      component="time"
      size="sm"
      c="dimmed"
      dateTime={date.toISOString()}
      title={formatInstantForDisplay(date, locale, timeZone)}
    >
      {start === end ? end : `${start} – ${end}`}
    </Text>
  );
}

function Person({ person }: Pick<HistorySave, "person">) {
  if (person)
    return (
      <Text size="sm" fw={500} style={{ overflowWrap: "anywhere" }}>
        {formatUserName(person)}
      </Text>
    );
  return (
    <Tooltip
      label="openBIS does not store who clears a value or removes a link"
      events={{ hover: true, focus: true, touch: true }}
      multiline
      maw={260}
      withArrow
    >
      <Group gap={4} wrap="nowrap" tabIndex={0}>
        <Text size="sm" c="dimmed">
          Person not recorded
        </Text>
        <IconInfoCircle size={14} aria-hidden />
      </Group>
    </Tooltip>
  );
}

/** Such as `Registered with 12 values and 1 parent`. */
function toRegistrationText(changes: readonly HistoryChange[]): string {
  const values = changes.filter(
    ({ type }) => type === "property" || type === "text" || type === "opaque",
  ).length;
  const parts = values > 0 ? [formatCount(values, "value")] : [];
  for (const change of changes)
    if (change.type === "links" && change.relation === "parent")
      parts.push(formatCount(change.added.count, "parent"));
  return parts.length > 0
    ? `Registered with ${parts.join(" and ")}`
    : "Registered";
}

/**
 * One item of [Entities/History/HistoryTimeline](?path=/docs/entities-history-historytimeline--docs):
 * who saved something, when, and what changed with it.
 *
 * - Several saves in a row show the difference between before the first and
 *   after the last one. The single ones open below.
 * - The registration is one line, because all values are new. They open below.
 */
export function HistoryEntry({
  item,
  assignments,
  names,
  isCurrent = false,
  showRegistered = false,
  stateHref,
}: HistoryEntryProps) {
  const detailsId = useId();
  const [isOpen, setOpen] = useState(false);
  const { person, time, since, saveCount, saves, changes, isRegistration } =
    item;
  const hasDetails = isRegistration
    ? changes.length > 0 && !showRegistered
    : saves.length > 0;
  const shared = { assignments, names };

  return (
    <Stack gap={6}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
        {/* Who and when. */}
        <Group gap="xs">
          <Person person={person} />
          <SaveTime time={time} since={since} />
          {isCurrent && (
            <Badge size="sm" variant="default">
              Current state
            </Badge>
          )}
          {saveCount > 1 && (
            <Badge size="sm" variant="light" color="gray">
              {`${saveCount} saves`}
            </Badge>
          )}
        </Group>
        {/* Everything as it was afterwards. */}
        {stateHref && (
          <Button
            component={Link}
            href={stateHref}
            prefetch={false}
            size="compact-xs"
            variant="subtle"
            flex="none"
            leftSection={<IconEye size={14} aria-hidden />}
          >
            Show state
          </Button>
        )}
      </Group>
      {/* What changed; of the registration only how much there was. */}
      {isRegistration ? (
        <Text size="sm">
          {showRegistered ? "Registered with" : toRegistrationText(changes)}
        </Text>
      ) : changes.length > 0 ? (
        <HistoryChanges changes={changes} {...shared} />
      ) : (
        <Text size="sm" c="dimmed">
          No difference between before and after
        </Text>
      )}
      {isRegistration && showRegistered && (
        <HistoryChanges changes={changes} {...shared} onlyNew />
      )}
      {/* Opens the values of the registration, or the single saves. */}
      {hasDetails && (
        <Button
          size="compact-xs"
          variant="default"
          style={{ alignSelf: "flex-start" }}
          aria-expanded={isOpen}
          aria-controls={detailsId}
          onClick={() => setOpen(!isOpen)}
        >
          {`${isOpen ? "Hide" : "Show"} ${isRegistration ? "details" : "each save"}`}
        </Button>
      )}
      {hasDetails && (
        <div id={detailsId} hidden={!isOpen}>
          {isOpen && isRegistration && (
            <HistoryChanges changes={changes} {...shared} onlyNew />
          )}
          {isOpen && !isRegistration && (
            <Stack gap="sm" mt={4}>
              {saves.map((save) => (
                <Stack key={save.time} gap={4}>
                  <SaveTime time={save.time} />
                  <HistoryChanges changes={save.changes} {...shared} />
                </Stack>
              ))}
              {saves.length < saveCount && (
                <Text size="sm" c="dimmed">
                  {`${saveCount - saves.length} older ones are not shown`}
                </Text>
              )}
            </Stack>
          )}
        </div>
      )}
    </Stack>
  );
}
