"use client";

import { ActionIcon, Menu, Text, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconCopy,
  IconDots,
  IconLock,
  IconSubtask,
  IconTags,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type {
  ChangeTags,
  EntityActionResult,
  FreezeEntity,
  LoadOwnTags,
} from "@/lib/entities/entityActions";
import {
  requestFreeze,
  requestOwnTags,
  requestTagChange,
} from "@/lib/entities/entityActionRequests";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { newEntityHref, toPlaceId } from "@/lib/utils/entityHref";
import { useEntityEdit } from "@/components/shared/EntityEdit/entityEditContext";
import { FreezeDialog } from "./FreezeDialog.client";
import { TagsDialog } from "./TagsDialog.client";

export interface EntityActionMenuProps {
  entity: OpenbisEntity;
  /** Offer *New child*; only for objects. @default false */
  canCreateChild?: boolean;
  /** Offer *Duplicate*; only for objects. @default false */
  canDuplicate?: boolean;
  /** The user may freeze the entity, and something is left to freeze. */
  canFreeze: boolean;
  /** Freezes the entity; without it, the server does. */
  onFreeze?: FreezeEntity;
  /** Changes the tags; without it, the server does. */
  onChangeTags?: ChangeTags;
  /** Loads all tags of the user; without it, from the server. */
  loadOwnTags?: LoadOwnTags;
}

const FINISH_EDITING = (
  <Text size="xs">Save or discard your changes first</Text>
);

const ICON = { size: 16, "aria-hidden": true } as const;

/**
 * What can be done with an entity as a whole, behind the ⋯ of its header.
 *
 * - An action the entity or the user does not have is left out. One that is
 *   only blocked at the moment stays, disabled, and says why.
 * - *New child* and *Duplicate* are links, so they open in a new tab as well,
 *   and unsaved changes on the page can stop them.
 * - Everyone who sees an entity can tag it, also if it is frozen.
 * - Tags and freezing wait for the end of the edit mode. Both load the page
 *   again, and a frozen entity could not be saved any more.
 */
export function EntityActionMenu({
  entity,
  canCreateChild = false,
  canDuplicate = false,
  canFreeze,
  onFreeze = requestFreeze,
  onChangeTags = requestTagChange,
  loadOwnTags = requestOwnTags,
}: EntityActionMenuProps) {
  const router = useRouter();
  const { mode } = useEntityEdit();
  const [tagsOpened, tagsDialog] = useDisclosure();
  const [freezeOpened, freezeDialog] = useDisclosure();

  const { kind, permId, code } = entity;
  const isObject = kind === "OBJECT";
  const place =
    entity.kind === "OBJECT"
      ? (entity.collection ?? entity.project)
      : undefined;
  const hasNew = isObject && (canCreateChild || canDuplicate);
  // Spaces and projects have no tags in openBIS.
  const tagged =
    entity.kind === "SPACE" || entity.kind === "PROJECT" ? null : entity;
  const isEditing = mode === "edit";
  if (!hasNew && !tagged && !canFreeze) return null;

  /** Shows the new state of the entity, and confirms it. */
  function finish(result: EntityActionResult, message: string) {
    if (result.ok) {
      router.refresh();
      notifications.show({
        color: "success",
        icon: <IconCheck size={16} aria-hidden />,
        message,
      });
    }
    return result;
  }

  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <Tooltip label="More actions" withArrow>
            <ActionIcon variant="default" size="lg" aria-label="More actions">
              <IconDots size={18} aria-hidden />
            </ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          {/* New objects that start from this one. */}
          {isObject && canCreateChild && !entity.frozenForChildren && (
            <Menu.Item
              component={Link}
              href={newEntityHref("OBJECT", {
                parentId: permId,
                placeId: place ? toPlaceId(place) : undefined,
              })}
              leftSection={<IconSubtask {...ICON} />}
            >
              New child
            </Menu.Item>
          )}
          {isObject && canCreateChild && entity.frozenForChildren && (
            <Menu.Item disabled leftSection={<IconSubtask {...ICON} />}>
              New child
              <Text size="xs">Frozen for children</Text>
            </Menu.Item>
          )}
          {isObject && canDuplicate && (
            <Menu.Item
              component={Link}
              href={newEntityHref("OBJECT", { sourceId: permId })}
              leftSection={<IconCopy {...ICON} />}
            >
              Duplicate
            </Menu.Item>
          )}
          {/* The tags of the user. */}
          {tagged && (
            <Menu.Item
              leftSection={<IconTags {...ICON} />}
              disabled={isEditing}
              onClick={tagsDialog.open}
            >
              Edit tags
              {isEditing && FINISH_EDITING}
            </Menu.Item>
          )}
          {/* What cannot be undone comes last. */}
          {canFreeze && (hasNew || tagged) && <Menu.Divider />}
          {canFreeze && (
            <Menu.Item
              color="danger"
              leftSection={<IconLock {...ICON} />}
              disabled={isEditing}
              onClick={freezeDialog.open}
            >
              {entity.frozen ? "Lock more" : "Freeze"}
              {isEditing && FINISH_EDITING}
            </Menu.Item>
          )}
        </Menu.Dropdown>
      </Menu>
      {/* The dialogs are outside the menu, which closes when they open. */}
      {tagged && (
        <TagsDialog
          tags={tagged.tags ?? []}
          opened={tagsOpened}
          onClose={tagsDialog.close}
          onSave={async (patch) =>
            finish(await onChangeTags(tagged.kind, permId, patch), "Tags saved")
          }
          loadOwnTags={loadOwnTags}
        />
      )}
      <FreezeDialog
        entity={entity}
        opened={freezeOpened}
        onClose={freezeDialog.close}
        onFreeze={async (flags) =>
          finish(await onFreeze(kind, permId, flags), `${code} is frozen`)
        }
      />
    </>
  );
}
