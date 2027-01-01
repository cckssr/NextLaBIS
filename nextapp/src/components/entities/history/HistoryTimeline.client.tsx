"use client";

import {
  Button,
  EmptyState,
  Stack,
  ThemeIcon,
  Timeline,
  Title,
} from "@mantine/core";
import {
  IconDatabase,
  IconFolderSymlink,
  IconHistory,
  IconLink,
  IconMessage,
  IconPencil,
  IconPlus,
  IconStack2,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";

import {
  HISTORY_STEP,
  historyHref,
  isFiltered,
  stateHref,
} from "@/lib/history/historyView";
import type {
  EntityHistory,
  HistoryItem,
  HistoryView,
} from "@/lib/history/model";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatCount } from "@/lib/utils/pluralize";
import { HistoryEntry } from "./HistoryEntry.client";

export interface HistoryTimelineProps {
  history: EntityHistory;
  /** The filters with which it was loaded. */
  view: HistoryView;
}

/** What an item is about; a pencil if it is about several things. */
function toIcon({ isRegistration, changes }: HistoryItem): Icon {
  if (isRegistration) return IconPlus;
  const icons = new Set(
    changes.map((change): Icon => {
      if (change.type === "move") return IconFolderSymlink;
      if (change.type === "comments") return IconMessage;
      if (change.type !== "links") return IconPencil;
      if (change.relation === "dataset") return IconDatabase;
      return change.relation === "content" ? IconStack2 : IconLink;
    }),
  );
  const [icon] = icons;
  return icons.size === 1 ? icon : IconPencil;
}

/**
 * Everything that was saved in an entity, newest first, with a timeline for
 * each day. Days are those of the user's time zone.
 */
export function HistoryTimeline({ history, view }: HistoryTimelineProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const { kind, permId, items, olderCount, assignments, names } = history;
  const format = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone,
  });
  const today = format.format(new Date());
  const days = Map.groupBy(items, ({ time }) => format.format(time));

  if (items.length === 0)
    return (
      <EmptyState
        icon={<IconHistory size={28} aria-hidden />}
        title="No changes match the filters"
      >
        <Button
          component={Link}
          href={historyHref(kind, permId)}
          replace
          scroll={false}
          variant="default"
        >
          Show all changes
        </Button>
      </EmptyState>
    );

  return (
    <Stack gap="lg">
      {[...days].map(([day, ofDay]) => (
        <Stack key={day} gap="sm" component="section" aria-label={day}>
          {/* The day. */}
          <Title order={2} size="h6" fw={600}>
            {day === today ? `Today, ${day}` : day}
          </Title>
          {/* What was saved on it. */}
          <Timeline bulletSize={26} lineWidth={1}>
            {ofDay.map((item) => {
              const BulletIcon = toIcon(item);
              return (
                <Timeline.Item
                  key={item.time}
                  bullet={
                    <ThemeIcon size={26} radius="xl" variant="default">
                      <BulletIcon size={14} aria-hidden />
                    </ThemeIcon>
                  }
                >
                  <HistoryEntry
                    item={item}
                    assignments={assignments}
                    names={names}
                    isCurrent={item === items[0] && !isFiltered(view)}
                    showRegistered={view.field !== null}
                    stateHref={
                      item === items[0] && !isFiltered(view)
                        ? undefined
                        : stateHref(kind, permId, item.time)
                    }
                  />
                </Timeline.Item>
              );
            })}
          </Timeline>
        </Stack>
      ))}
      {/* Loads the next ones, and stays where it is. */}
      {olderCount > 0 && (
        <Button
          component={Link}
          href={historyHref(kind, permId, {
            ...view,
            limit: view.limit + HISTORY_STEP,
          })}
          replace
          scroll={false}
          prefetch={false}
          variant="default"
          style={{ alignSelf: "flex-start" }}
        >
          {`Show older (${formatCount(olderCount, "entry", "entries")})`}
        </Button>
      )}
    </Stack>
  );
}
