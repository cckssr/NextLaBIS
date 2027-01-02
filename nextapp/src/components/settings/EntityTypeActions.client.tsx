"use client";

import { Button, Group, Menu, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconAdjustments,
  IconCheck,
  IconCopy,
  IconPencil,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { canEditFields, isFilesType } from "@/lib/masterdata/internalTypes";
import type { EntityTypeDetails } from "@/lib/masterdata/model";
import {
  editTypeFieldsHref,
  typeHref,
  typeListHref,
} from "@/lib/masterdata/typeHref";
import {
  requestEntityTypeChange,
  requestEntityTypeDeletion,
  requestNewEntityType,
} from "@/lib/masterdata/typeRequests";
import {
  toEntityTypeSettings,
  type TypeChoices,
} from "@/lib/masterdata/typeSettings";
import { formatCount } from "@/lib/utils/pluralize";
import { DeleteTypeDialog } from "./DeleteTypeDialog.client";
import { EntityTypeForm } from "./EntityTypeForm.client";
import { TypeFormDialog } from "./TypeFormDialog.client";
import { TypeMenu } from "./TypeMenu.client";

export interface EntityTypeActionsProps {
  type: EntityTypeDetails;
  /** By default the server does these four. */
  onLoadChoices?: () => Promise<TypeChoices>;
  onChange?: typeof requestEntityTypeChange;
  onDelete?: typeof requestEntityTypeDeletion;
  onCreate?: typeof requestNewEntityType;
}

/** What an administrator can do with a type. */
export function EntityTypeActions({
  type,
  onLoadChoices,
  onChange = requestEntityTypeChange,
  onDelete = requestEntityTypeDeletion,
  onCreate = requestNewEntityType,
}: EntityTypeActionsProps) {
  const { kind, code, isInternal, entityCount, assignments } = type;
  const limitedCount = type.limitedPropertyTypes.length;
  const router = useRouter();
  const [dialog, setDialog] = useState<"settings" | "copy" | "delete" | null>(
    null,
  );
  const kindLabel = ENTITY_KIND_LABELS[kind].toLowerCase();
  const close = () => setDialog(null);

  function showDone(message: string) {
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message,
    });
  }

  return (
    <Group gap="xs" ms="auto">
      {/* Used most, so it is not in the menu. */}
      {canEditFields(type) && (
        <Button
          component={Link}
          href={editTypeFieldsHref(kind, code)}
          variant="default"
          leftSection={<IconPencil size={16} aria-hidden />}
        >
          {isFilesType(type) ? "Remove properties" : "Edit properties"}
        </Button>
      )}
      <TypeMenu
        code={code}
        blockedBy={
          isInternal
            ? "it belongs to openBIS"
            : entityCount > 0
              ? `${formatCount(entityCount, kindLabel)} of this type`
              : limitedCount > 0
                ? `openBIS would delete ${formatCount(limitedCount, "property type")} with it`
                : undefined
        }
        onDelete={() => setDialog("delete")}
      >
        <Menu.Item
          leftSection={<IconAdjustments size={16} aria-hidden />}
          onClick={() => setDialog("settings")}
        >
          Edit settings
        </Menu.Item>
        <Menu.Item
          leftSection={<IconCopy size={16} aria-hidden />}
          onClick={() => setDialog("copy")}
        >
          Duplicate
        </Menu.Item>
      </TypeMenu>
      {/* Settings of the type itself. */}
      <TypeFormDialog
        title={`Settings of ${code}`}
        opened={dialog === "settings"}
        onClose={close}
        onLoadChoices={onLoadChoices}
      >
        {(choices) => (
          <EntityTypeForm
            kind={kind}
            stored={toEntityTypeSettings(type)}
            isInternal={isInternal}
            choices={choices}
            onSubmit={(_settings, changes) => onChange(kind, code, changes)}
            onDone={() => {
              showDone(`Settings of ${code} saved`);
              close();
              router.refresh();
            }}
            onCancel={close}
          />
        )}
      </TypeFormDialog>
      {/* A new type with the same fields. */}
      <TypeFormDialog
        title={`Duplicate ${code}`}
        opened={dialog === "copy"}
        onClose={close}
        onLoadChoices={onLoadChoices}
      >
        {(choices) => (
          <Stack>
            <Text size="sm">
              The copy gets{" "}
              {assignments.length > 0
                ? `the ${formatCount(assignments.length, "property", "properties")} of ${code}`
                : "no properties"}
              , but no {kindLabel}s.
            </Text>
            <EntityTypeForm
              kind={kind}
              template={{
                ...toEntityTypeSettings(type),
                code: "",
                generatedCodePrefix: "",
              }}
              choices={choices}
              onSubmit={(settings) => onCreate(kind, settings, code)}
              onDone={(copy) => {
                showDone(`${copy} created`);
                router.push(typeHref(kind, copy));
              }}
              onCancel={close}
            />
          </Stack>
        )}
      </TypeFormDialog>
      {/* Question before the deletion. */}
      <DeleteTypeDialog
        name={`${kindLabel} type`}
        code={code}
        hint={
          assignments.length > 0
            ? `Its list of ${formatCount(assignments.length, "property", "properties")} is lost. The property types stay.`
            : undefined
        }
        opened={dialog === "delete"}
        onClose={close}
        onDelete={() => onDelete(kind, code)}
        onDone={() => {
          showDone(`${code} deleted`);
          router.push(typeListHref(kind));
        }}
      />
    </Group>
  );
}
