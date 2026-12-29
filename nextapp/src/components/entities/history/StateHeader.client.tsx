"use client";

import { Button, Group, Text, Title } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { historyHref, stateHref } from "@/lib/history/historyView";
import type { EntityState } from "@/lib/history/model";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";

export type StateHeaderProps = Pick<
  EntityState,
  "kind" | "permId" | "code" | "name" | "time" | "olderTime" | "newerTime"
>;

/** A link that looks like a button, or a disabled one without a page. */
function StepButton({
  href,
  icon,
  children,
}: {
  href: string | null;
  icon: { leftSection: ReactNode } | { rightSection: ReactNode };
  children: ReactNode;
}) {
  const style = { variant: "default", size: "xs", ...icon } as const;
  if (href === null)
    return (
      <Button {...style} disabled>
        {children}
      </Button>
    );
  return (
    <Button component={Link} href={href} {...style}>
      {children}
    </Button>
  );
}

/**
 * Title of the page of an earlier state, with the ways to the states before
 * and after it, and back to the history.
 */
export function StateHeader({
  kind,
  permId,
  code,
  name,
  time,
  olderTime,
  newerTime,
}: StateHeaderProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const date = new Date(time);
  // As in the history, without the time zone.
  const format = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  });
  const hrefOf = (other: number | null) =>
    other === null ? null : stateHref(kind, permId, other);

  return (
    <Group justify="space-between" align="flex-end">
      {/* When, and of what. */}
      <Group gap="xs" align="baseline" miw={0}>
        <Title order={1} size="h2">
          {"State on "}
          <time
            dateTime={date.toISOString()}
            title={formatInstantForDisplay(date, locale, timeZone)}
          >
            {format.format(date)}
          </time>
        </Title>
        <Text c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {name === null ? code : `${name} · ${code}`}
        </Text>
      </Group>
      {/* The states next to it, and the way back. */}
      <Group gap="xs">
        <StepButton
          href={hrefOf(olderTime)}
          icon={{ leftSection: <IconChevronLeft size={14} aria-hidden /> }}
        >
          Older
        </StepButton>
        <StepButton
          href={hrefOf(newerTime)}
          icon={{ rightSection: <IconChevronRight size={14} aria-hidden /> }}
        >
          Newer
        </StepButton>
        <Button
          component={Link}
          href={historyHref(kind, permId)}
          variant="default"
          size="xs"
        >
          Back to history
        </Button>
      </Group>
    </Group>
  );
}
