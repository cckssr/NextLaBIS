"use client";

import { Button, Checkbox, Select, Stack } from "@mantine/core";
import { useContext, useRef, useState } from "react";

import type { RelatedObject, SearchObjects } from "@/lib/objects/model";
import { requestObjects } from "@/lib/objects/objectRequests";
import { EntityEditContext } from "@/components/shared/EntityEdit/entityEditContext";
import { OBJECT_SEARCH_TEXTS, useObjectSearch } from "./useObjectSearch";

export interface ObjectLinkFormProps {
  onInsert: (object: RelatedObject) => void;
  /** Finds the objects to offer; by default the server does. */
  onSearch?: SearchObjects;
}

/**
 * Chooses the object for a link in a rich text
 * ([Shared/RichText/RichTextObjectButton](?path=/docs/shared-richtext-richtextobjectbutton--docs)).
 *
 * On the page of an object, or of a new one, the chosen object can also become
 * a parent. This is off by default, and saved with the other changes.
 */
export function ObjectLinkForm({
  onInsert,
  onSearch = requestObjects,
}: ObjectLinkFormProps) {
  const [object, setObject] = useState<RelatedObject | null>(null);
  const [asParent, setAsParent] = useState(false);
  const insertRef = useRef<HTMLButtonElement>(null);
  const parents = useContext(EntityEditContext)?.parents;
  const isExcluded = object !== null && parents?.excluded.has(object.permId);

  const { failed, selectProps } = useObjectSearch({
    onSearch: (text) => onSearch({ text }),
    onPick: (picked) => {
      setObject(picked);
      // Enter then inserts it; the button is disabled until the next render.
      setTimeout(() => insertRef.current?.focus());
    },
    selected: object ? { value: object.permId, label: object.code } : undefined,
    withType: true,
  });

  function insert() {
    if (!object) return;
    if (asParent && !isExcluded) parents?.add(object);
    onInsert(object);
  }

  return (
    <Stack gap="sm">
      {/* Search by name, code, type, path, and permId. */}
      <Select
        {...selectProps}
        label="Object"
        placeholder="Name, code, or permId"
        data-autofocus
        value={object?.permId ?? null}
        allowDeselect={false}
        error={failed && OBJECT_SEARCH_TEXTS.failed}
        // Outside, a click on an option would close the form.
        comboboxProps={{ withinPortal: false }}
      />
      {/* Only where the page has parents that can be changed. */}
      {parents && (
        <Checkbox
          label="Also add as parent"
          description={
            isExcluded ? "Already linked, or this object itself" : undefined
          }
          checked={asParent && !isExcluded}
          disabled={isExcluded}
          onChange={(event) => setAsParent(event.currentTarget.checked)}
        />
      )}
      <Button
        ref={insertRef}
        size="xs"
        disabled={!object}
        onClick={insert}
        style={{ alignSelf: "flex-start" }}
      >
        Insert link
      </Button>
    </Stack>
  );
}
