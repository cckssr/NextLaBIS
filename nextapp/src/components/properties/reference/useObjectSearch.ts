import { Loader, type ComboboxItem } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  createElement,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import { pickerListProps } from "../base/usePropertySelect";
import { ObjectSummary } from "./ObjectSummary";
import { PickedOption } from "./PickedOption";

/** Pause in typing after which the search starts. */
const SEARCH_DELAY_MS = 250;

export const OBJECT_SEARCH_TEXTS = {
  searching: "Searching…",
  nothingFound: "No matching objects",
  notSearched: "No results",
  failed: "The search failed. Change the text to try again.",
} as const;

export interface ObjectSearchOptions<T extends ObjectReferenceOption> {
  /** Finds objects, best matches first; without text, any to start with. */
  onSearch: (text: string) => Promise<T[]>;
  onPick: (object: T) => void;
  /** permIds of objects that are not offered, e.g. because they are linked. */
  exclude?: ReadonlySet<string>;
  /**
   * permIds of objects in the list of the field. They are offered with a check
   * mark, and picking one again calls `onUnpick`.
   */
  picked?: ReadonlySet<string>;
  onUnpick?: (object: T) => void;
  /** What the field holds; its label in the input is no text to search for. */
  selected?: ComboboxItem;
  /** Empty the input after each object, ready for the next one. */
  clearAfterPick?: boolean;
  /** Leave the list open after each object. */
  stayOpen?: boolean;
  /** Says the type of each object, where there can be several. */
  withType?: boolean;
}

/**
 * Search for objects on a Mantine `Select`. The server searches, because the
 * browser never has all objects.
 *
 * - Nothing is loaded before the list opens.
 * - Enter picks the only match, and never removes one, also if the search is still running: a barcode
 *   scanner sends it right after the text.
 *
 * @returns `selectProps` for the `Select`, which still needs a `value`, and
 *   whether the last search failed
 */
export function useObjectSearch<T extends ObjectReferenceOption>({
  onSearch,
  onPick,
  exclude,
  picked,
  onUnpick,
  selected,
  clearAfterPick = false,
  stayOpen = false,
  withType = false,
}: ObjectSearchOptions<T>) {
  const [input, setInput] = useState("");
  const [opened, setOpened] = useState(false);
  const text = input === selected?.label ? "" : input.trim();
  const [searchText] = useDebouncedValue(text, SEARCH_DELAY_MS);
  const [result, setResult] = useState<{
    text: string;
    /** `null` if the search failed. */
    objects: T[] | null;
  } | null>(null);
  /** Text the user confirmed with Enter before its search was done. */
  const confirmedText = useRef<string | null>(null);
  /** Mantine closes the list right after an option was picked. */
  const ignoresClose = useRef(false);

  const offered = (objects: T[] | null | undefined) =>
    (objects ?? []).filter(({ permId }) => !exclude?.has(permId));

  function pick(object: T) {
    setInput(clearAfterPick ? "" : object.code);
    onPick(object);
  }

  function pickOnly(objects: T[]) {
    if (objects.length !== 1) return;
    if (!stayOpen) setOpened(false);
    // Scanning an object twice must not remove it.
    if (picked?.has(objects[0].permId)) setInput("");
    else pick(objects[0]);
  }

  const search = useEffectEvent(onSearch);
  const finish = useEffectEvent((objects: T[] | null) => {
    setResult({ text: searchText, objects });
    // An earlier search can still end after Enter.
    if (confirmedText.current !== searchText) return;
    confirmedText.current = null;
    pickOnly(offered(objects));
  });
  useEffect(() => {
    // Nothing is loaded for a user who only edits something else.
    if (!opened) return;
    let outdated = false;
    const finishUnlessOutdated = (objects: T[] | null) => {
      if (!outdated) finish(objects);
    };
    search(searchText).then(finishUnlessOutdated, () =>
      finishUnlessOutdated(null),
    );
    return () => {
      outdated = true;
    };
  }, [opened, searchText]);

  const settled = result?.text === text;
  const failed = settled && result.objects === null;
  const objects = offered(result?.objects);
  const items = objects.map(({ permId, code }) => ({
    value: permId,
    label: code,
  }));

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || text === "") return;
    // Mantine picks the highlighted option itself.
    if (event.currentTarget.getAttribute("aria-activedescendant")) return;
    event.preventDefault();
    if (settled) pickOnly(objects);
    else confirmedText.current = text;
  }

  return {
    failed,
    inputText: input,
    selectProps: {
      searchable: true,
      // Without the object that is chosen already, the input would be empty.
      data:
        selected && !items.some(({ value }) => value === selected.value)
          ? [selected, ...items]
          : items,
      // The server has searched already.
      filter: () => items,
      searchValue: input,
      onSearchChange: (next: string) => {
        if (next !== input) confirmedText.current = null;
        setInput(next);
      },
      /** For options; clearing is up to the caller. */
      onChange: (permId: string | null) => {
        const object = objects.find((o) => o.permId === permId);
        if (!object) return;
        ignoresClose.current = stayOpen;
        if (picked?.has(object.permId)) {
          setInput("");
          onUnpick?.(object);
        } else pick(object);
      },
      onKeyDown: handleKeyDown,
      dropdownOpened: opened,
      onDropdownOpen: () => setOpened(true),
      onDropdownClose: () => {
        if (!ignoresClose.current) setOpened(false);
        ignoresClose.current = false;
      },
      renderOption: ({ option }: { option: ComboboxItem }) => {
        const object = objects.find(({ permId }) => permId === option.value);
        if (!object) return option.label;
        const summary = createElement(ObjectSummary, { object, withType });
        return picked
          ? createElement(
              PickedOption,
              { picked: picked.has(object.permId), announce: true },
              summary,
            )
          : summary;
      },
      rightSection:
        opened && !settled ? createElement(Loader, { size: "xs" }) : undefined,
      autoComplete: "off",
      spellCheck: false,
      ...pickerListProps(
        failed
          ? OBJECT_SEARCH_TEXTS.notSearched
          : settled
            ? OBJECT_SEARCH_TEXTS.nothingFound
            : OBJECT_SEARCH_TEXTS.searching,
      ),
    },
  };
}
