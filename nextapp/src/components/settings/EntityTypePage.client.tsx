"use client";

import {
  Anchor,
  Badge,
  Group,
  Stack,
  Tabs,
  Text,
  Title,
  VisuallyHidden,
} from "@mantine/core";
import Link from "next/link";
import { Fragment } from "react";

import { PropertyFormPreview } from "@/components/properties/form/PropertyFormPreview.client";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { FILES_TYPE_NOTE, isFilesType } from "@/lib/masterdata/internalTypes";
import type { EntityTypeDetails } from "@/lib/masterdata/model";
import type { TypeGroup } from "@/lib/masterdata/typeGroups";
import { propertyTypeHref } from "@/lib/masterdata/typeHref";
import type { SearchObjects } from "@/lib/objects/model";
import { searchHref } from "@/lib/search/searchQuery";
import { formatCount } from "@/lib/utils/pluralize";
import { EntityTypeActions } from "./EntityTypeActions.client";
import { GroupsOfType, type GroupsOfTypeProps } from "./GroupsOfType.client";
import { TypeFieldTable } from "./TypeFieldTable.client";

export interface EntityTypePageProps {
  type: EntityTypeDetails;
  /** The user is an administrator of the server. @default false */
  canEdit?: boolean;
  /** All groups of object types; `null` if the type cannot be in one. */
  groups?: readonly TypeGroup[] | null;
  /** By default the server changes the groups. */
  onChangeGroups?: GroupsOfTypeProps["onChange"];
  /** Finds objects in the preview; by default the server does. */
  onSearchObjects?: SearchObjects;
}

/** A type with its fields, and the form they make. */
export function EntityTypePage({
  type,
  canEdit = false,
  groups,
  onChangeGroups,
  onSearchObjects,
}: EntityTypePageProps) {
  const { kind, code, description, assignments, entityCount } = type;
  return (
    <Stack gap="md">
      {/* What the type is, and how much it is used. */}
      <Stack gap={4}>
        <Group gap="sm">
          <Title
            order={1}
            flex="0 1 auto"
            size="h2"
            style={{ overflowWrap: "anywhere" }}
          >
            {code}
          </Title>
          {type.isInternal && (
            <Badge variant="default" tt="none">
              Internal
            </Badge>
          )}
          {canEdit && <EntityTypeActions type={type} />}
        </Group>
        {description && <Text size="sm">{description}</Text>}
        <Text size="sm" c="dimmed">
          {entityCount > 0 ? (
            <Anchor
              component={Link}
              href={searchHref({
                kind,
                filters: [{ id: "type", value: code }],
              })}
              inherit
            >
              {formatCount(entityCount, ENTITY_KIND_LABELS[kind].toLowerCase())}
            </Anchor>
          ) : (
            `No ${ENTITY_KIND_LABELS[kind].toLowerCase()} you can see has this type`
          )}
          {type.settings.validationPlugin &&
            ` · Checked by ${type.settings.validationPlugin}`}
          {type.generatedCodePrefix &&
            ` · Generated codes start with ${type.generatedCodePrefix}`}
        </Text>
        {/* Why it has no fields to edit. */}
        {isFilesType(type) && <Text size="sm">{FILES_TYPE_NOTE}</Text>}
        {/* They would go with the type, so nobody can delete it. */}
        {type.limitedPropertyTypes.length > 0 && (
          <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
            Property types only for objects of this type:{" "}
            {type.limitedPropertyTypes.map((propertyCode, index) => (
              <Fragment key={propertyCode}>
                {index > 0 && ", "}
                <Anchor
                  component={Link}
                  href={propertyTypeHref(propertyCode)}
                  inherit
                >
                  {propertyCode}
                </Anchor>
              </Fragment>
            ))}
          </Text>
        )}
      </Stack>
      {/* Groups that it is in. */}
      {groups && (
        <GroupsOfType
          typeCode={code}
          groups={groups}
          canEdit={canEdit}
          onChange={onChangeGroups}
        />
      )}
      {/* The fields as a list, or as the form for a new entity. */}
      <Tabs defaultValue="fields" keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="fields">Properties ({assignments.length})</Tabs.Tab>
          <Tabs.Tab value="preview">Preview</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="fields" pt="sm">
          <TypeFieldTable assignments={assignments} />
        </Tabs.Panel>
        <Tabs.Panel value="preview" pt="sm">
          <Stack gap="md">
            {/* Level above the sections of the form. */}
            <VisuallyHidden component="h2">Preview of the form</VisuallyHidden>
            <Text size="sm" c="dimmed">
              The form for a new {ENTITY_KIND_LABELS[kind].toLowerCase()} of
              this type. Nothing entered here is saved.
            </Text>
            <PropertyFormPreview
              assignments={assignments}
              onSearchObjects={onSearchObjects}
            />
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
