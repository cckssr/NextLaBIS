"use client";

import { Button, Group, Menu } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAdjustments, IconCheck, IconPencil } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { editTermsHref, VOCABULARIES_HREF } from "@/lib/masterdata/typeHref";
import {
  requestVocabularyChange,
  requestVocabularyDeletion,
} from "@/lib/masterdata/typeRequests";
import type { VocabularyDetails } from "@/lib/masterdata/vocabulary";
import { formatCount } from "@/lib/utils/pluralize";
import { DeleteTypeDialog } from "./DeleteTypeDialog.client";
import { TypeMenu } from "./TypeMenu.client";
import { VocabularyDialog } from "./VocabularyDialog.client";

export interface VocabularyActionsProps {
  vocabulary: VocabularyDetails;
  /** By default the server does both. */
  onChange?: typeof requestVocabularyChange;
  onDelete?: typeof requestVocabularyDeletion;
}

/** What an administrator can do with a vocabulary. */
export function VocabularyActions({
  vocabulary,
  onChange = requestVocabularyChange,
  onDelete = requestVocabularyDeletion,
}: VocabularyActionsProps) {
  const { code, description, urlTemplate, isInternal, usedIn, terms } =
    vocabulary;
  const router = useRouter();
  const [dialog, setDialog] = useState<"settings" | "delete" | null>(null);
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
        href={editTermsHref(code)}
        variant="default"
        leftSection={<IconPencil size={16} aria-hidden />}
      >
        Edit terms
      </Button>
      <TypeMenu
        code={code}
        blockedBy={
          isInternal
            ? "it belongs to openBIS"
            : usedIn.length > 0
              ? `used in ${formatCount(usedIn.length, "property type")}`
              : undefined
        }
        onDelete={() => setDialog("delete")}
      >
        {!isInternal && (
          <Menu.Item
            leftSection={<IconAdjustments size={16} aria-hidden />}
            onClick={() => setDialog("settings")}
          >
            Edit settings
          </Menu.Item>
        )}
      </TypeMenu>
      <VocabularyDialog
        stored={{ code, description, urlTemplate }}
        opened={dialog === "settings"}
        onClose={close}
        onSubmit={(settings) => onChange(settings)}
        onDone={() => {
          showDone(`Settings of ${code} saved`);
          close();
          router.refresh();
        }}
      />
      {/* Question before the deletion. */}
      <DeleteTypeDialog
        name="vocabulary"
        code={code}
        hint={
          terms.length > 0
            ? `Its ${formatCount(terms.length, "term")} will be lost.`
            : undefined
        }
        opened={dialog === "delete"}
        onClose={close}
        onDelete={() => onDelete(code)}
        onDone={() => {
          showDone(`${code} deleted`);
          router.push(VOCABULARIES_HREF);
        }}
      />
    </Group>
  );
}
