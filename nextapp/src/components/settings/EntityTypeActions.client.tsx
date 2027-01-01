"use client";

import { Button, Group, Menu } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAdjustments, IconCheck, IconPencil } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { EntityTypeDetails } from "@/lib/masterdata/model";
import { editTypeFieldsHref, typeListHref } from "@/lib/masterdata/typeHref";
import {
  requestEntityTypeChange,
  requestEntityTypeDeletion,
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
  /** By default the server does these three. */
  onLoadChoices?: () => Promise<TypeChoices>;
  onChange?: typeof requestEntityTypeChange;
  onDelete?: typeof requestEntityTypeDeletion;
}

/** What an administrator can do with a type. */
export function EntityTypeActions({
  type,
  onLoadChoices,
  onChange = requestEntityTypeChange,
  onDelete = requestEntityTypeDeletion,
}: EntityTypeActionsProps) {
  const { kind, code, isInternal, entityCount, assignments } = type;
  const router = useRouter();
  const [dialog, setDialog] = useState<"settings" | "delete" | null>(null);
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
      <Button
        component={Link}
        href={editTypeFieldsHref(kind, code)}
        variant="default"
        leftSection={<IconPencil size={16} aria-hidden />}
      >
        Edit fields
      </Button>
      <TypeMenu
        code={code}
        blockedBy={
          isInternal
            ? "it belongs to openBIS"
            : entityCount > 0
              ? `${formatCount(entityCount, kindLabel)} of this type`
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
      {/* Question before the deletion. */}
      <DeleteTypeDialog
        name={`${kindLabel} type`}
        code={code}
        hint={
          assignments.length > 0
            ? `Its list of ${formatCount(assignments.length, "field")} is lost. The property types stay.`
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
