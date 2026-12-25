"use client";

import { DataList, Group, Text } from "@mantine/core";
import { Fragment, useId, type ReactNode } from "react";

import type { OpenbisEntity, PersonRef } from "../../../lib/model/OpenBISModel";
import { formatTimestampForDisplay } from "../../../lib/properties/format/dateTime";
import { useDisplayLocale } from "../../../lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "../../../lib/properties/format/displayTimeZoneContext";
import { formatUserName } from "../../../lib/utils/userFunctions";
import { PropertyCopyButton } from "../../properties/base/PropertyCopyButton.client";
import { CollapsibleSection } from "../../shared/CollapsibleSection/CollapsibleSection.client";
import classes from "./EntityIdentification.module.css";

export interface EntityIdentificationProps {
  entity: OpenbisEntity;
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DataList.Item>
      <DataList.ItemLabel>{label}</DataList.ItemLabel>
      <DataList.ItemValue maw="100%">{children}</DataList.ItemValue>
    </DataList.Item>
  );
}

function CopyableItem({
  label,
  value,
  copyLabel,
}: {
  label: string;
  value: string;
  copyLabel: string;
}) {
  return (
    <Item label={label}>
      <Group gap={4} wrap="nowrap" align="flex-start">
        <Text size="sm" miw={0} style={{ overflowWrap: "anywhere" }}>
          {/* Break an identifier after a slash, not within a code. */}
          {value.split(/(?<=.\/)/).map((part, index) => (
            <Fragment key={index}>
              {index > 0 && <wbr />}
              {part}
            </Fragment>
          ))}
        </Text>
        <PropertyCopyButton value={value} label={copyLabel} />
      </Group>
    </Item>
  );
}

function EventItem({
  label,
  date,
  person,
}: {
  label: string;
  date: Date;
  person?: PersonRef;
}) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  // Seconds say nothing here; without them the date fits on one line.
  const minute = `${date.toISOString().slice(0, 16)}:00+00:00`;
  const name = formatUserName(person);
  return (
    <Item label={label}>
      <time dateTime={date.toISOString()}>
        {formatTimestampForDisplay(minute, locale, timeZone)}
      </time>
      {name && (
        <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {`by ${name}`}
        </Text>
      )}
    </Item>
  );
}

/**
 * How openBIS identifies the entity, and who registered and modified it when.
 * Items the entity does not have are left out: spaces and datasets have no
 * identifier, and their permId is the code in the header. Collapsed at first on
 * phones, where it would push the properties off the screen.
 */
export function EntityIdentification({ entity }: EntityIdentificationProps) {
  const headingId = useId();
  const permIdIsCode = (entity.permId as string) === entity.code;
  return (
    <CollapsibleSection
      id={headingId}
      title="Identification"
      order={2}
      size="h5"
      gap="xs"
      collapsedOnPhone
    >
      <DataList orientation="vertical" className={classes.root}>
        {/* What openBIS and other systems find the entity by. */}
        {"identifier" in entity && (
          <CopyableItem
            label="Identifier"
            value={entity.identifier}
            copyLabel="Copy identifier (changes when moved)"
          />
        )}
        {!permIdIsCode && (
          <CopyableItem
            label="PermId"
            value={entity.permId}
            copyLabel="Copy permId (never changes)"
          />
        )}
        {/* Who registered and modified it, and when. */}
        <EventItem
          label="Registered"
          date={entity.registrationDate}
          person={entity.registrator}
        />
        <EventItem
          label="Modified"
          date={entity.modificationDate}
          person={"modifier" in entity ? entity.modifier : undefined}
        />
      </DataList>
    </CollapsibleSection>
  );
}
