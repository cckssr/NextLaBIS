"use client";

import { ActionIcon, Menu, Text, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconCopy,
  IconDots,
  IconFolderSymlink,
  IconHistory,
  IconLock,
  IconSearch,
  IconSubtask,
  IconTags,
  IconTrash,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { isDeletedForGood } from "@/lib/entities/deletion";
import type {
  ActionRights,
  ChangeTags,
  DeleteEntity,
  EntityActionResult,
  FreezeEntity,
  LoadMovePlaces,
  LoadOwnTags,
  MoveEntity,
  RestoreDeletion,
} from "@/lib/entities/entityActions";
import {
  requestDeletion,
  requestFreeze,
  requestMove,
  requestMovePlaces,
  requestOwnTags,
  requestRestore,
  requestTagChange,
} from "@/lib/entities/entityActionRequests";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { ONLY_FILES } from "@/lib/entities/freezeState";
import { getPlaceOf, isMovable } from "@/lib/entities/movePlace";
import { historyHref } from "@/lib/history/historyView";
import { hasHistory } from "@/lib/history/model";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { isSearchPlace, searchInHref } from "@/lib/search/searchQuery";
import { entityHref, newEntityHref, toPlaceId } from "@/lib/utils/entityHref";
import { useEntityEdit } from "@/components/shared/EntityEdit/entityEditContext";
import { useEntityTab } from "@/components/shared/EntityEdit/entityTabsContext";
import { DeletedNotice } from "./DeletedNotice.client";
import { DeleteDialog } from "./DeleteDialog.client";
import { FreezeDialog } from "./FreezeDialog.client";
import { MoveDialog } from "./MoveDialog.client";
import { TagsDialog } from "./TagsDialog.client";

export interface EntityActionMenuProps {
  entity: OpenbisEntity;
  /** Offer *New child*; only for objects. @default false */
  canCreateChild?: boolean;
  /** Offer *Duplicate*; only for objects. @default false */
  canDuplicate?: boolean;
  /** What the user may do with the entity itself (`getActionRights`). */
  rights: ActionRights;
  /**
   * What is in the entity, e.g. `3 datasets`. It goes to the trash with it. A
   * project or space can be deleted only without any.
   */
  contents?: readonly string[];
  /** Freezes the entity or its files; without it, the server does. */
  onFreeze?: FreezeEntity;
  /** Changes the tags; without it, the server does. */
  onChangeTags?: ChangeTags;
  /** Loads all tags of the user; without it, from the server. */
  loadOwnTags?: LoadOwnTags;
  /** Moves the entity; without it, the server does. */
  onMove?: MoveEntity;
  /** Loads where it can go; without it, from the server. */
  loadMovePlaces?: LoadMovePlaces;
  /** Deletes the entity; without it, the server does. */
  onDelete?: DeleteEntity;
  /** Undoes the deletion; without it, the server does. */
  onRestore?: RestoreDeletion;
}

const FINISH_EDITING = (
  <Text size="xs">Save or discard your changes first</Text>
);

const ICON = { size: 16, "aria-hidden": true } as const;

/** How a notification says that something worked. */
const DONE = {
  color: "success",
  icon: <IconCheck size={16} aria-hidden />,
} as const;

/** Time to undo a deletion; longer than a message that is only read. */
const UNDO_TIME_MS = 10_000;

/**
 * What can be done with an entity as a whole, behind the ⋯ of its header.
 *
 * - An action the entity or the user does not have is left out. One that is
 *   only blocked at the moment stays, disabled, and says why.
 * - *Search in this space* (or project, or collection), *New child*,
 *   *Duplicate*, and *Show history* are links, so they open in a new tab as
 *   well, and unsaved changes on the page can stop them.
 * - Everyone who sees an entity can tag it, also if it is frozen.
 * - Everything but the links waits for the end of the edit mode: it loads the
 *   page again, and a frozen or deleted entity could not be saved any more.
 * - After deleting, the page above opens, with an undo if there is a trash.
 */
export function EntityActionMenu({
  entity,
  canCreateChild = false,
  canDuplicate = false,
  rights,
  contents = [],
  onFreeze = requestFreeze,
  onChangeTags = requestTagChange,
  loadOwnTags = requestOwnTags,
  onMove = requestMove,
  loadMovePlaces = requestMovePlaces,
  onDelete = requestDeletion,
  onRestore = requestRestore,
}: EntityActionMenuProps) {
  const router = useRouter();
  const { mode } = useEntityEdit();
  const [tagsOpened, tagsDialog] = useDisclosure();
  const [freezeOpened, freezeDialog] = useDisclosure();
  const [moveOpened, moveDialog] = useDisclosure();
  const [deleteOpened, deleteDialog] = useDisclosure();
  const tab = useEntityTab();

  const { kind, permId, code } = entity;
  const isObject = kind === "OBJECT";
  const place =
    entity.kind === "OBJECT"
      ? (entity.collection ?? entity.project)
      : undefined;
  // Spaces and projects have no tags in openBIS.
  const tagged =
    entity.kind === "SPACE" || entity.kind === "PROJECT" ? null : entity;
  const { canFreeze, canFreezeFiles, canMove, canDelete } = rights;
  const movable = canMove && isMovable(entity) ? entity : null;
  const hasFinal = canFreeze || canFreezeFiles || canDelete;
  const isEditing = mode === "edit";
  const hasPast = hasHistory(kind);
  const page = { kind, id: permId };
  const isPlace = isSearchPlace(page);

  /** Why the entity cannot be deleted at the moment. */
  const undeletable = entity.frozen
    ? "Frozen"
    : isDeletedForGood(kind) && contents.length > 0
      ? "Only possible when empty"
      : null;

  /** Shows the new state of the entity, and confirms it. */
  function finish(result: EntityActionResult, message: string) {
    if (result.ok) {
      router.refresh();
      notifications.show({ ...DONE, message });
    }
    return result;
  }

  /** Stays on the page that opens next, long enough to undo it. */
  function confirmDeletion(deletionId: string | null) {
    const base = { id: `deleted-${kind}-${permId}`, ...DONE };
    if (deletionId === null) {
      notifications.show({ ...base, message: `${code} deleted` });
      return;
    }

    async function handleUndo(id: string) {
      // Nothing may close it before there is an answer.
      notifications.update({ ...notice, autoClose: false });
      const result = await onRestore(id);
      if (result.ok) {
        // The lists of the page that is open now.
        router.refresh();
        notifications.update({ ...notice, autoClose: UNDO_TIME_MS });
      }
      return result;
    }

    const notice = {
      ...base,
      autoClose: UNDO_TIME_MS,
      message: (
        <DeletedNotice
          code={code}
          href={entityHref(kind, permId)}
          onUndo={() => handleUndo(deletionId)}
          onOpen={() => notifications.hide(base.id)}
        />
      ),
    };
    notifications.show(notice);
  }

  async function handleDelete(reason: string) {
    const result = await onDelete(kind, permId, reason);
    if (!result.ok) return result;
    // The page of the entity does not exist any more.
    const above = getPlaceOf(entity);
    router.replace(above ? entityHref(above.kind, above.permId) : "/dashboard");
    tab?.close();
    confirmDeletion(result.deletionId);
    return result;
  }

  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <Tooltip label="More actions" withArrow>
            <ActionIcon
              variant="default"
              // As high as *Edit* next to it.
              size="input-sm"
              aria-label="More actions"
            >
              <IconDots size={18} aria-hidden />
            </ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          {/* What is in it. */}
          {isPlace && (
            <Menu.Item
              component={Link}
              href={searchInHref(page)}
              leftSection={<IconSearch {...ICON} />}
            >
              Search in this {ENTITY_KIND_LABELS[kind].toLowerCase()}
            </Menu.Item>
          )}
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
          {/* Its place. */}
          {movable && (
            <Menu.Item
              leftSection={<IconFolderSymlink {...ICON} />}
              disabled={isEditing}
              onClick={moveDialog.open}
            >
              Move
              {isEditing && FINISH_EDITING}
            </Menu.Item>
          )}
          {/* What changed so far; openBIS keeps no history of spaces. */}
          {hasPast && (
            <Menu.Item
              component={Link}
              href={historyHref(kind, permId)}
              leftSection={<IconHistory {...ICON} />}
            >
              Show history
            </Menu.Item>
          )}
          {/* What takes the entity away from its users comes last. */}
          {hasFinal && <Menu.Divider />}
          {(canFreeze || canFreezeFiles) && (
            <Menu.Item
              color="danger"
              leftSection={<IconLock {...ICON} />}
              disabled={isEditing}
              onClick={freezeDialog.open}
            >
              {entity.frozen
                ? "Lock more"
                : canFreeze
                  ? "Freeze"
                  : "Freeze files"}
              {isEditing && FINISH_EDITING}
            </Menu.Item>
          )}
          {canDelete && (
            <Menu.Item
              color="danger"
              leftSection={<IconTrash {...ICON} />}
              disabled={isEditing || undeletable !== null}
              onClick={deleteDialog.open}
            >
              Delete
              {undeletable ? (
                <Text size="xs">{undeletable}</Text>
              ) : (
                isEditing && FINISH_EDITING
              )}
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
      {movable && (
        <MoveDialog
          entity={movable}
          opened={moveOpened}
          onClose={moveDialog.close}
          loadPlaces={loadMovePlaces}
          onMove={async (place) =>
            finish(
              await onMove(movable.kind, permId, place),
              `${code} moved to ${place.name ?? place.code}`,
            )
          }
        />
      )}
      <DeleteDialog
        entity={entity}
        contents={contents}
        opened={deleteOpened}
        onClose={deleteDialog.close}
        onDelete={handleDelete}
      />
      <FreezeDialog
        entity={entity}
        canFreeze={canFreeze}
        canFreezeFiles={canFreezeFiles}
        opened={freezeOpened}
        onClose={freezeDialog.close}
        onFreeze={async (scope) =>
          finish(
            await onFreeze(kind, permId, scope),
            scope === ONLY_FILES
              ? `Files of ${code} are frozen`
              : `${code} is frozen`,
          )
        }
      />
    </>
  );
}
