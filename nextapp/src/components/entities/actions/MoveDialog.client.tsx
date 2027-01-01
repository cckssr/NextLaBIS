"use client";

import { Button, Group, Loader, Modal, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import {
  getPlaceOf,
  type MovableEntity,
  type MovableKind,
} from "@/lib/entities/movePlace";
import type { EntityPlace } from "@/lib/entities/newEntity";
import { toPlaceId } from "@/lib/utils/entityHref";
import {
  PLACE_LABELS,
  PlaceSelect,
} from "@/components/entities/create/PlaceSelect.client";
import { ActionError, type ActionErrorProps } from "./ActionError.client";

/** What follows an entity, and what does not. */
const GOES_ALONG: Record<MovableKind, string> = {
  PROJECT: "Everything in it goes along.",
  COLLECTION: "Its objects and datasets go along.",
  OBJECT:
    "Its datasets go along. Its children and components stay where they are.",
};

export interface MoveDialogProps {
  entity: MovableEntity;
  opened: boolean;
  onClose: () => void;
  /** Loads where the user can move entities of this kind. */
  loadPlaces: (kind: MovableKind) => Promise<EntityPlace[]>;
  onMove: (place: EntityPlace) => Promise<EntityActionResult>;
}

/** Mounted with the dialog, so that it starts anew each time. */
function MoveForm({
  entity,
  onClose,
  loadPlaces,
  onMove,
}: Omit<MoveDialogProps, "opened">) {
  const { kind } = entity;
  const current = getPlaceOf(entity);
  const currentId = current && toPlaceId(current);
  const [places, setPlaces] = useState<EntityPlace[] | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<ActionErrorProps["failure"]>(null);

  useEffect(() => {
    let isCurrent = true;
    loadPlaces(kind).then(
      (loaded) =>
        isCurrent &&
        setPlaces(loaded.filter((place) => toPlaceId(place) !== currentId)),
      () =>
        isCurrent &&
        setFailure({
          error: "The places could not be loaded. Open the dialog again.",
        }),
    );
    return () => {
      isCurrent = false;
    };
  }, [kind, currentId, loadPlaces]);

  const place = places?.find((p) => toPlaceId(p) === placeId);
  const isLoading = places === null && failure === null;
  const kindLabel = ENTITY_KIND_LABELS[kind].toLowerCase();

  async function handleSubmit() {
    if (!place || sending) return;
    setSending(true);
    setFailure(null);
    const result = await onMove(place);
    if (result.ok) return onClose();
    setSending(false);
    setFailure(result);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <Stack>
        {/* Where it is now. */}
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          {current
            ? `This ${kindLabel} is in ${current.identifier ?? current.code}.`
            : `This ${kindLabel} is in no space.`}
        </Text>
        {/* Where it goes. */}
        <PlaceSelect
          label={`New ${PLACE_LABELS[kind].toLowerCase()}`}
          places={places ?? []}
          value={placeId}
          onChange={setPlaceId}
          disabled={places === null || sending}
          rightSection={
            isLoading ? <Loader size="xs" aria-label="Loading" /> : undefined
          }
        />
        {places?.length === 0 && (
          <Text size="sm">There is no other place you can move it to.</Text>
        )}
        {/* What the move means. */}
        <Text size="sm">
          {GOES_ALONG[kind]} The permId and links stay the same. Who can see or
          edit it depends on the new place.
        </Text>
        <ActionError failure={failure} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button type="submit" loading={sending} disabled={!place}>
            Move
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/**
 * Moves an object, a collection, or a project to another place.
 *
 * - It offers only places where the user can, without the current one.
 * - It says what goes along. Moving the children too, as the ELN can, is not
 *   possible.
 * - It needs no confirmation: moving it back is the same action again.
 */
export function MoveDialog({ opened, onClose, ...form }: MoveDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Move ${ENTITY_KIND_LABELS[form.entity.kind].toLowerCase()}`}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <MoveForm {...form} onClose={onClose} />
    </Modal>
  );
}
