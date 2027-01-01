"use client";

import { Anchor, DataList, Group, Text } from "@mantine/core";
import Link from "next/link";
import { Fragment, useId, type ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { historyHref, stateHref } from "@/lib/history/historyView";
import { hasHistory } from "@/lib/history/model";
import type { OpenbisEntity, PersonRef } from "@/lib/model/OpenBISModel";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatUserName } from "@/lib/utils/userFunctions";
import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";
import { CollapsibleSection } from "@/components/shared/CollapsibleSection/CollapsibleSection.client";
import classes from "./EntityIdentification.module.css";

export interface EntityIdentificationProps {
  entity: OpenbisEntity;
}

/** One label with its value. */
function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DataList.Item>
      <DataList.ItemLabel>{label}</DataList.ItemLabel>
      <DataList.ItemValue maw="100%">{children}</DataList.ItemValue>
    </DataList.Item>
  );
}

/** A value to paste elsewhere, with a copy button. */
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
        <CopyTextButton value={value} label={copyLabel} />
      </Group>
    </Item>
  );
}

/** When something happened to the entity, and who did it. */
function EventItem({
  label,
  date,
  person,
  children,
}: {
  label: string;
  date: Date;
  person?: PersonRef;
  children?: ReactNode;
}) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const name = formatUserName(person);
  return (
    <Item label={label}>
      <time dateTime={date.toISOString()}>
        {formatInstantForDisplay(date, locale, timeZone)}
      </time>
      {name && (
        <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {`by ${name}`}
        </Text>
      )}
      {children}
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
  const source =
    entity.kind === "DATASET" ? (entity.object ?? entity.collection) : null;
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
        >
          {/* What a measurement was made of, as openBIS knew it then. */}
          {source && (
            <div>
              <Anchor
                component={Link}
                href={stateHref(
                  source.kind,
                  source.permId,
                  entity.registrationDate.getTime(),
                )}
                size="sm"
              >
                {`Show ${ENTITY_KIND_LABELS[source.kind].toLowerCase()} at that time`}
              </Anchor>
            </div>
          )}
        </EventItem>
        <EventItem
          label="Modified"
          date={entity.modificationDate}
          person={"modifier" in entity ? entity.modifier : undefined}
        >
          {hasHistory(entity.kind) && (
            <div>
              <Anchor
                component={Link}
                href={historyHref(entity.kind, entity.permId)}
                size="sm"
              >
                Show history
              </Anchor>
            </div>
          )}
        </EventItem>
      </DataList>
    </CollapsibleSection>
  );
}
