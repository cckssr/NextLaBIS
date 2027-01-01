"use client";

import { Button, Group, Modal, Stack, TagsInput, Text } from "@mantine/core";
import { useEffect, useState } from "react";

import type {
  ActionFailure,
  EntityActionResult,
  LoadOwnTags,
} from "@/lib/entities/entityActions";
import {
  MAX_TAG_LENGTH,
  toTagPatch,
  uniqueTags,
  validateTag,
  type TagPatch,
} from "@/lib/entities/tags";
import { ErrorCode } from "@/components/shared/ErrorCode/ErrorCode.client";

export interface TagsDialogProps {
  /** The tags the user has on the entity. */
  tags: readonly string[];
  opened: boolean;
  onClose: () => void;
  onSave: (patch: TagPatch) => Promise<EntityActionResult>;
  /** Loads all tags of the user, to choose from. */
  loadOwnTags: LoadOwnTags;
}

/** Mounted with the dialog, so that it starts anew each time. */
function TagsForm({
  tags,
  onClose,
  onSave,
  loadOwnTags,
}: Omit<TagsDialogProps, "opened">) {
  const [value, setValue] = useState<string[]>([...tags]);
  const [search, setSearch] = useState("");
  const [ownTags, setOwnTags] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Omit<ActionFailure, "ok"> | null>(
    null,
  );

  useEffect(() => {
    let isCurrent = true;
    loadOwnTags().then(
      (loaded) => isCurrent && setOwnTags(uniqueTags(loaded)),
      // Without suggestions, tags can still be typed.
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [loadOwnTags]);

  /** Takes over the tags openBIS accepts; the error names what is wrong. */
  function handleChange(next: string[]) {
    const refused = next.map(validateTag).find((text) => text !== null);
    setFailure(refused ? { error: refused } : null);
    if (!refused) setValue(uniqueTags(next));
  }

  async function handleSubmit() {
    // A tag that was typed, but not finished with Enter.
    const typed = search.trim();
    const typedError = typed ? validateTag(typed) : null;
    if (typedError) return setFailure({ error: typedError });
    const patch = toTagPatch(tags, typed ? [...value, typed] : value);
    if (patch.add.length === 0 && patch.remove.length === 0) return onClose();

    setSending(true);
    setFailure(null);
    const result = await onSave(patch);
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
        <Text size="sm">
          Tags are personal: only you see them, and other users have their own.
        </Text>
        <TagsInput
          label="Your tags"
          description="Enter, a space, or a comma ends a tag."
          placeholder={value.length === 0 ? "Choose or type a tag" : undefined}
          data={ownTags}
          value={value}
          onChange={handleChange}
          searchValue={search}
          onSearchChange={(text) => {
            setSearch(text);
            if (text) setFailure(null);
          }}
          splitChars={[",", " "]}
          maxLength={MAX_TAG_LENGTH}
          error={failure?.error}
          disabled={sending}
          clearable
          clearButtonProps={{ "aria-label": "Remove all tags" }}
          // Below the field, the suggestions would cover the buttons.
          comboboxProps={{ position: "top" }}
          data-autofocus
        />
        {/* Code of an error on the server; its text is at the field. */}
        <ErrorCode code={failure?.errorCode} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button type="submit" loading={sending}>
            Save
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/**
 * Changes the tags the user has on an entity.
 *
 * - It says that nobody else sees them, because users expect the opposite.
 * - It suggests the tags the user has already; a new one is simply typed.
 * - Tags openBIS would refuse, e.g. with a slash, are not taken over.
 */
export function TagsDialog({ opened, onClose, ...form }: TagsDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Edit tags"
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <TagsForm {...form} onClose={onClose} />
    </Modal>
  );
}
