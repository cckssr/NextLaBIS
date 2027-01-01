"use client";

import {
  Anchor,
  Badge,
  DataList,
  Group,
  List,
  ScrollArea,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import Link from "next/link";
import type { ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { describeDataType } from "@/lib/masterdata/describeAssignment";
import type { PropertyTypeDetails } from "@/lib/masterdata/model";
import {
  TYPE_KINDS,
  typeHref,
  vocabularyHref,
} from "@/lib/masterdata/typeHref";
import { PropertyTypeActions } from "./PropertyTypeActions.client";

/** One setting of the property type; left out without a value. */
function Item({ label, children }: { label: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <DataList.Item>
      <DataList.ItemLabel>{label}</DataList.ItemLabel>
      <DataList.ItemValue maw="100%" style={{ overflowWrap: "anywhere" }}>
        {children}
      </DataList.ItemValue>
    </DataList.Item>
  );
}

export interface PropertyTypePageProps extends PropertyTypeDetails {
  /** The user is an administrator of the server. @default false */
  canEdit?: boolean;
}

/** A property type: its settings, and the types that have it. */
export function PropertyTypePage({
  propertyType,
  usedIn,
  canEdit = false,
}: PropertyTypePageProps) {
  const {
    code,
    label,
    description,
    vocabularyCode,
    vocabularyTerms,
    schema,
    metaData,
  } = propertyType;
  return (
    <Stack gap="lg">
      {/* Name, and what it means. */}
      <Stack gap={4}>
        <Group gap="sm">
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {label}
          </Title>
          {propertyType.managedInternally && (
            <Badge variant="default" tt="none">
              Internal
            </Badge>
          )}
          {canEdit && !propertyType.managedInternally && (
            <PropertyTypeActions propertyType={propertyType} usedIn={usedIn} />
          )}
        </Group>
        {description && <Text size="sm">{description}</Text>}
      </Stack>
      {/* Its settings, the same in every type. */}
      <DataList>
        <Item label="Code">{code}</Item>
        <Item label="Data type">{describeDataType(propertyType)}</Item>
        <Item label="Vocabulary">
          {vocabularyCode && (
            <Anchor
              component={Link}
              href={vocabularyHref(vocabularyCode)}
              inherit
            >
              {vocabularyCode}
            </Anchor>
          )}
        </Item>
        <Item label="Shown as">{metaData?.custom_widget}</Item>
        <Item label="XML schema">
          {schema && (
            <ScrollArea.Autosize mah={240}>
              <Text component="pre" size="xs" ff="monospace" m={0}>
                {schema}
              </Text>
            </ScrollArea.Autosize>
          )}
        </Item>
      </DataList>
      {/* Values to choose from. */}
      {vocabularyTerms && (
        <Stack component="section" gap="xs">
          <Title order={2} size="h4">
            Terms ({vocabularyTerms.length})
          </Title>
          <ScrollArea.Autosize mah={320}>
            <List size="sm">
              {vocabularyTerms.map((term) => (
                <List.Item key={term.code}>
                  {term.label}{" "}
                  <Text span size="xs" c="dimmed">
                    {term.code}
                  </Text>
                </List.Item>
              ))}
            </List>
          </ScrollArea.Autosize>
        </Stack>
      )}
      {/* The types that have it, by kind. */}
      <Stack component="section" gap="xs">
        <Title order={2} size="h4">
          Used in ({usedIn.length})
        </Title>
        {usedIn.length === 0 && (
          <Text size="sm" c="dimmed">
            No type has this property.
          </Text>
        )}
        {TYPE_KINDS.map((kind) => {
          const types = usedIn.filter((usage) => usage.kind === kind);
          if (types.length === 0) return null;
          return (
            <div key={kind}>
              <Text size="sm" c="dimmed">
                {ENTITY_KIND_LABELS[kind]} types
              </Text>
              <List size="sm">
                {types.map(({ typeCode, mandatory }) => (
                  <List.Item key={typeCode}>
                    <Anchor
                      component={Link}
                      href={typeHref(kind, typeCode)}
                      inherit
                    >
                      {typeCode}
                    </Anchor>
                    {mandatory && ", mandatory"}
                  </List.Item>
                ))}
              </List>
            </div>
          );
        })}
      </Stack>
    </Stack>
  );
}
