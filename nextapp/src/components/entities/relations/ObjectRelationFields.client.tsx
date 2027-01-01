"use client";

import { Box, Fieldset, Group, Stack, Text } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";

import type { WithName } from "@/lib/entities/model";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type {
  ObjectRelation,
  RelatedObject,
  SearchObjects,
} from "@/lib/objects/model";
import { requestObjects } from "@/lib/objects/objectRequests";
import {
  NO_RELATION_CHANGES,
  parseRelationDraft,
  planRelationRestore,
  relationDraftKey,
  toRelatedObject,
  toRelationDraft,
  toRelationPatch,
} from "@/lib/objects/objectRelations";
import { PropertyDraftNotice } from "@/components/properties/form/PropertyDraftNotice.client";
import { revealInSections } from "@/components/shared/CollapsibleSection/sectionEvents";
import {
  useEntityEdit,
  useEntityEditPart,
} from "@/components/shared/EntityEdit/entityEditContext";
import { useLocalDraft } from "@/components/shared/EntityEdit/useLocalDraft";
import { EntityTable } from "../tables/EntityTable.client";
import { ObjectPicker } from "./ObjectPicker.client";
import { RelatedObjectItem } from "./RelatedObjectItem.client";

/** One object of the relation, as labels name it. */
const SINGULAR: Record<ObjectRelation, string> = {
  parents: "parent",
  children: "child",
};

export interface ObjectRelationFieldsProps {
  relation: ObjectRelation;
  /** The objects linked now; for a new object, those it starts with. */
  objects: readonly WithName<OpenbisObject>[];
  /**
   * permIds that cannot be linked: the object itself, and those linked the
   * other way round.
   */
  exclude?: readonly string[];
  /** The object itself is frozen for this relation. @default false */
  frozen?: boolean;
  /** Key of the draft of the object; the relation gets its own next to it. */
  draftKey?: string;
  /** Finds objects to add; without it, the server searches. */
  onSearch?: SearchObjects;
}

/**
 * The parents or the children of an object, as a part of the edit mode of the
 * page
 * ([Shared/EntityEdit/EntityEditProvider](?path=/docs/shared-entityedit-entityeditprovider--docs)):
 * a table for reading, a list with a search field for editing.
 *
 * - Only what was added and removed is saved, never the whole list. openBIS
 *   leaves out objects the user may not see, and they have to stay linked.
 * - Added objects come first, and removed ones stay until they are saved, so
 *   the list shows what saving will do.
 * - A link has two ends, and either object can be frozen. If it is this one,
 *   nothing can be changed; if it is the other one, only its link is locked.
 * - Unsaved changes are kept in the browser, like those of the properties.
 */
export function ObjectRelationFields({
  relation,
  objects,
  exclude,
  frozen = false,
  draftKey,
  onSearch = requestObjects,
}: ObjectRelationFieldsProps) {
  const singular = SINGULAR[relation];
  const rootRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [changes, setChanges] = useState(NO_RELATION_CHANGES);
  const { mode, saving, resume, startEditing, ...edit } = useEntityEdit();

  const add = useCallback(
    (object: RelatedObject) =>
      setChanges(({ added, removed }) => ({
        added: [object, ...added],
        removed,
      })),
    [],
  );

  const linked = useMemo(
    () => objects.map((object) => toRelatedObject(object, relation)),
    [objects, relation],
  );
  const removed = useMemo(
    () => linked.filter(({ permId }) => changes.removed.includes(permId)),
    [linked, changes],
  );
  const notOffered = useMemo(
    () =>
      new Set([
        ...(exclude ?? []),
        ...[...linked, ...changes.added].map(({ permId }) => permId),
      ]),
    [exclude, linked, changes],
  );

  const draftContent = useMemo(() => toRelationDraft(changes), [changes]);
  const draft = useLocalDraft({
    draftKey: draftKey && relationDraftKey(draftKey, relation),
    changes: draftContent,
    parse: parseRelationDraft,
    planRestore: (found) =>
      // Nothing can be restored into a frozen object.
      frozen || edit.frozen
        ? null
        : planRelationRestore(
            objects.map(({ permId }) => permId),
            found,
          ),
  });
  const { found } = draft;

  // A text can link an object and add it as a parent at once.
  const canAddParents = relation === "parents" && !frozen && found === null;
  const parents = useMemo(
    () => (canAddParents ? { excluded: notOffered, add } : undefined),
    [canAddParents, notOffered, add],
  );

  /** What the bar lists. */
  const fields = useMemo(
    () =>
      [...changes.added, ...removed].map(({ permId, code }) => ({
        key: `${relation}-${permId}`,
        label: `${singular === "parent" ? "Parent" : "Child"} ${code}`,
        changed: true,
        hasError: false,
      })),
    [changes, removed, relation, singular],
  );

  function focusRoot() {
    if (!rootRef.current) return;
    revealInSections(rootRef.current);
    rootRef.current.focus({ preventScroll: true });
  }

  useEntityEditPart(
    {
      fields,
      locked: found !== null,
      backup: draft.status,
      loading: draft.loading,
      parents,
    },
    {
      prepare: () => {
        const patch = toRelationPatch(changes);
        return patch ? { [relation]: patch } : {};
      },
      // An error concerns the whole change, so the bar shows it.
      applyResult: (result) => {
        if (result.ok) setChanges(NO_RELATION_CHANGES);
        return [];
      },
      discard: () => {
        setChanges(NO_RELATION_CHANGES);
        return () => setChanges(changes);
      },
      focus: focusRoot,
      focusFirstError: () => false,
      focusField: (key) => {
        const permId = key.slice(relation.length + 1);
        const item = rootRef.current?.querySelector(
          `[data-related="${CSS.escape(permId)}"]`,
        );
        if (!item) return;
        revealInSections(item);
        item.querySelector("button")?.focus({ preventScroll: true });
        item.scrollIntoView({ block: "nearest" });
      },
    },
  );

  function handleRestore() {
    if (!found) return;
    setChanges(found.plan);
    draft.acceptFound();
    startEditing();
  }

  // Coming back to the tab; Discard in the bar still drops the changes.
  const resumeDraft = useEffectEvent(handleRestore);
  const isResuming = resume && found !== null;
  useEffect(() => {
    if (isResuming) resumeDraft();
  }, [isResuming]);

  function handleDiscardFound() {
    draft.discardFound();
    focusRoot();
  }

  function takeBack(permId: string) {
    setChanges(({ added, removed }) => ({
      added: added.filter((object) => object.permId !== permId),
      removed,
    }));
    // Its button is gone.
    pickerRef.current?.focus();
  }

  function toggleRemoved(permId: string) {
    setChanges(({ added, removed }) => ({
      added,
      removed: removed.includes(permId)
        ? removed.filter((id) => id !== permId)
        : [...removed, permId],
    }));
  }

  return (
    <Box
      ref={rootRef}
      role="group"
      aria-label={relation === "parents" ? "Parents" : "Children"}
      tabIndex={-1}
      style={{ outline: "none" }}
    >
      {/* Unsaved changes of an earlier visit: restore or discard them first. */}
      {found && !isResuming && (
        <Box mb="sm">
          <PropertyDraftNotice
            savedAt={found.savedAt}
            restorable={[
              ...found.plan.added.map(({ code }) => `${code} added`),
              ...linked
                .filter(({ permId }) => found.plan.removed.includes(permId))
                .map(({ code }) => `${code} removed`),
            ]}
            conflicts={[]}
            dropped={[]}
            onRestore={handleRestore}
            onDiscard={handleDiscardFound}
          />
        </Box>
      )}
      {mode === "view" ? (
        objects.length > 0 && <EntityTable rows={objects} />
      ) : (
        <Fieldset
          variant="unstyled"
          // Browsers give a fieldset a margin and let wide content stretch it.
          mx={0}
          miw={0}
          disabled={saving || found !== null}
        >
          <Stack gap="sm">
            {/* Search field, or why nothing can be added. */}
            {frozen ? (
              <Group gap="xs" wrap="nowrap" c="dimmed">
                <IconLock size={16} aria-hidden style={{ flexShrink: 0 }} />
                <Text size="sm">
                  {`Frozen in openBIS: ${relation} can be neither added nor removed.`}
                </Text>
              </Group>
            ) : (
              <ObjectPicker
                ref={pickerRef}
                label={`Add ${singular}`}
                exclude={notOffered}
                onSearch={(text) => onSearch({ text, relation })}
                onPick={add}
              />
            )}
            {/* The linked objects, new ones first. */}
            {linked.length + changes.added.length > 0 && (
              <Stack component="ul" gap="xs" m={0} p={0}>
                {changes.added.map((object) => (
                  <RelatedObjectItem
                    key={object.permId}
                    object={object}
                    change="added"
                    onToggle={() => takeBack(object.permId)}
                  />
                ))}
                {linked.map((object) => (
                  <RelatedObjectItem
                    key={object.permId}
                    object={object}
                    change={removed.includes(object) ? "removed" : undefined}
                    onToggle={
                      frozen ? undefined : () => toggleRemoved(object.permId)
                    }
                  />
                ))}
              </Stack>
            )}
          </Stack>
        </Fieldset>
      )}
    </Box>
  );
}
