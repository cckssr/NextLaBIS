"use client";

import { Loader, Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  useEffect,
  useEffectEvent,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";

import type { RelatedObject } from "@/lib/objects/model";
import { pickerListProps } from "@/components/properties/base/usePropertySelect";
import { ObjectSummary } from "@/components/properties/reference/ObjectSummary";

/** Pause in typing after which the search starts. */
const SEARCH_DELAY_MS = 250;

export const OBJECT_PICKER_TEXTS = {
  searching: "Searching…",
  nothingFound: "No matching objects",
  notSearched: "No results",
  failed: "The search failed. Change the text to try again.",
} as const;

export interface ObjectPickerProps {
  /** What picking does, e.g. *Add parent*; also starts the placeholder. */
  label: string;
  /** permIds of objects that are not offered, e.g. because they are chosen. */
  exclude: ReadonlySet<string>;
  /** Finds objects, best matches first; without text, any to start with. */
  onSearch: (text: string) => Promise<RelatedObject[]>;
  onPick: (object: RelatedObject) => void;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Finds objects and hands them over one after the other. It is empty again
 * after each one, so the list of what was chosen belongs to the parent.
 *
 * The server searches, because the browser never has all objects. Enter picks
 * the only match, as in the other pickers.
 */
export function ObjectPicker({
  label,
  exclude,
  onSearch,
  onPick,
  ref,
}: ObjectPickerProps) {
  const [text, setText] = useState("");
  const [opened, setOpened] = useState(false);
  const [searchText] = useDebouncedValue(text.trim(), SEARCH_DELAY_MS);
  const [result, setResult] = useState<{
    text: string;
    /** `null` if the search failed. */
    objects: RelatedObject[] | null;
  } | null>(null);

  const search = useEffectEvent(onSearch);
  useEffect(() => {
    // Nothing is loaded for a user who only edits something else.
    if (!opened) return;
    let outdated = false;
    const finish = (objects: RelatedObject[] | null) => {
      if (!outdated) setResult({ text: searchText, objects });
    };
    search(searchText).then(finish, () => finish(null));
    return () => {
      outdated = true;
    };
  }, [opened, searchText]);

  const settled = result?.text === text.trim();
  const failed = settled && result.objects === null;
  const objects = (result?.objects ?? []).filter(
    ({ permId }) => !exclude.has(permId),
  );

  function pick(permId: string | null) {
    const object = objects.find((o) => o.permId === permId);
    if (!object) return;
    onPick(object);
    setText("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || text.trim() === "" || !settled) return;
    // Mantine picks the highlighted option itself.
    if (event.currentTarget.getAttribute("aria-activedescendant")) return;
    if (objects.length !== 1) return;
    event.preventDefault();
    pick(objects[0].permId);
  }

  return (
    <Select
      ref={ref}
      // No label above it: it stands right below the heading of its list.
      aria-label={label}
      placeholder={`${label} by name, code, type, or path`}
      searchable
      value={null}
      onChange={pick}
      searchValue={text}
      onSearchChange={setText}
      onKeyDown={handleKeyDown}
      dropdownOpened={opened}
      onDropdownOpen={() => setOpened(true)}
      onDropdownClose={() => setOpened(false)}
      data={objects.map(({ permId, code }) => ({ value: permId, label: code }))}
      // The server has searched already.
      filter={({ options }) => options}
      renderOption={({ option }) => {
        const object = objects.find((o) => o.permId === option.value);
        return object && <ObjectSummary object={object} withType />;
      }}
      rightSection={opened && !settled ? <Loader size="xs" /> : undefined}
      error={failed && OBJECT_PICKER_TEXTS.failed}
      autoComplete="off"
      spellCheck={false}
      {...pickerListProps(
        failed
          ? OBJECT_PICKER_TEXTS.notSearched
          : settled
            ? OBJECT_PICKER_TEXTS.nothingFound
            : OBJECT_PICKER_TEXTS.searching,
      )}
    />
  );
}
