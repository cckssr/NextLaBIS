"use client";

import { Button, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPencil } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PropertyTypeDetails } from "@/lib/masterdata/model";
import { PROPERTY_TYPES_HREF } from "@/lib/masterdata/typeHref";
import {
  requestPropertyTypeChange,
  requestPropertyTypeDeletion,
} from "@/lib/masterdata/typeRequests";
import {
  toPropertyTypeSettings,
  type TypeChoices,
} from "@/lib/masterdata/typeSettings";
import { formatCount } from "@/lib/utils/pluralize";
import { DeleteTypeDialog } from "./DeleteTypeDialog.client";
import { PropertyTypeForm } from "./PropertyTypeForm.client";
import { TypeFormDialog } from "./TypeFormDialog.client";
import { TypeMenu } from "./TypeMenu.client";

export interface PropertyTypeActionsProps extends PropertyTypeDetails {
  /** By default the server does these three. */
  onLoadChoices?: () => Promise<TypeChoices>;
  onChange?: typeof requestPropertyTypeChange;
  onDelete?: typeof requestPropertyTypeDeletion;
}

/** What an administrator can do with a property type of their own. */
export function PropertyTypeActions({
  propertyType,
  usedIn,
  onLoadChoices,
  onChange = requestPropertyTypeChange,
  onDelete = requestPropertyTypeDeletion,
}: PropertyTypeActionsProps) {
  const { code } = propertyType;
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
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
      <Button
        variant="default"
        leftSection={<IconPencil size={16} aria-hidden />}
        onClick={() => setDialog("edit")}
      >
        Edit
      </Button>
      <TypeMenu
        code={code}
        blockedBy={
          usedIn.length > 0
            ? `used in ${formatCount(usedIn.length, "type")}`
            : undefined
        }
        onDelete={() => setDialog("delete")}
      />
      {/* All settings, with the fixed ones disabled. */}
      <TypeFormDialog
        title={`Edit ${code}`}
        opened={dialog === "edit"}
        onClose={close}
        onLoadChoices={onLoadChoices}
      >
        {(choices) => (
          <PropertyTypeForm
            stored={toPropertyTypeSettings(propertyType)}
            usageCount={usedIn.length}
            choices={choices}
            onSubmit={(_settings, changes) => onChange(code, changes)}
            onDone={() => {
              showDone(`${code} saved`);
              close();
              router.refresh();
            }}
            onCancel={close}
          />
        )}
      </TypeFormDialog>
      {/* Question before the deletion. */}
      <DeleteTypeDialog
        name="property type"
        code={code}
        hint="No type has it, so no value is lost."
        opened={dialog === "delete"}
        onClose={close}
        onDelete={() => onDelete(code)}
        onDone={() => {
          showDone(`${code} deleted`);
          router.push(PROPERTY_TYPES_HREF);
        }}
      />
    </Group>
  );
}
