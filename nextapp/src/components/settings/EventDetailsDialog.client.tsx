"use client";

import { DataList, Modal, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";

import { EVENT_ACTION_LABELS } from "@/lib/events/eventLog";
import type { LoggedEvent } from "@/lib/events/model";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatUserName } from "@/lib/utils/userFunctions";

export interface EventDetailsDialogProps {
  event: LoggedEvent | null;
  opened: boolean;
  onClose: () => void;
}

/** A line of the list; without a value, there is none. */
function Item({ label, children }: { label: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <DataList.Item>
      <DataList.ItemLabel>{label}</DataList.ItemLabel>
      <DataList.ItemValue
        maw="100%"
        style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
      >
        {children}
      </DataList.ItemValue>
    </DataList.Item>
  );
}

/** Everything the log knows about one event. */
export function EventDetailsDialog({
  event,
  opened,
  onClose,
}: EventDetailsDialogProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  if (!event) return null;
  const { details, frozenParts } = event;
  const describe = (date: Date | undefined, user: PersonRef | undefined) =>
    [
      date && formatInstantForDisplay(date, locale, timeZone),
      user && `by ${formatUserName(user)}`,
    ]
      .filter(Boolean)
      .join(" ");
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${event.kindLabel} ${event.code}`}
      size="lg"
    >
      <Stack gap="lg">
        {/* What happened to what. */}
        <DataList>
          <Item label={EVENT_ACTION_LABELS[event.action]}>
            {describe(event.date, event.user)}
          </Item>
          <Item label="Reason">{event.reason}</Item>
          <Item label="Frozen with it">{frozenParts?.join(", ")}</Item>
          <Item label="Type">{event.typeCode}</Item>
          <Item label="Place">{event.place}</Item>
          <Item label="permId">{event.permId}</Item>
          <Item label="Created">
            {describe(
              event.creationDate,
              event.creator ? { userId: event.creator } : undefined,
            )}
          </Item>
        </DataList>
        {/* What it held. */}
        {details.length > 0 && (
          <Stack component="section" gap="xs">
            <Title order={3} size="h5">
              Last values and links
            </Title>
            <DataList>
              {details.map(({ label, value }, index) => (
                <Item key={index} label={label}>
                  {value}
                </Item>
              ))}
            </DataList>
          </Stack>
        )}
        {event.action === "DELETION" && details.length === 0 && (
          <Text size="sm" c="dimmed">
            The server kept no values of it.
          </Text>
        )}
      </Stack>
    </Modal>
  );
}
