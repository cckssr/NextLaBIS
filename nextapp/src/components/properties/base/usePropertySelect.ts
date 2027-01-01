import type {
  ComboboxItem,
  ComboboxParsedItem,
  OptionsFilter,
} from "@mantine/core";
import { createElement, useMemo, useState, type KeyboardEvent } from "react";

/** Height after which the list of options scrolls, in px. */
const LIST_MAX_HEIGHT = 220;

/**
 * Props of a searchable Mantine `Select` for its list of options.
 *
 * @param message - Shown instead of options
 */
export function pickerListProps(message: string) {
  return {
    // A listbox may only contain options, so the message is a disabled one.
    nothingFoundMessage: createElement(
      "span",
      { role: "option", "aria-selected": false, "aria-disabled": true },
      message,
    ),
    // The listbox itself scrolls. Mantine's scroll area inside it would be a
    // scrollable element that the keyboard cannot reach.
    withScrollArea: false,
    // The list would cover the fields around it, although the user (or the
    // page, after "Use this value") only went to the field. A click, typing,
    // or an arrow key opens it.
    openOnFocus: false,
    styles: {
      options: {
        maxHeight: LIST_MAX_HEIGHT,
        overflowY: "auto" as const,
        paddingInlineEnd: "var(--combobox-padding)",
      },
    },
  };
}

/**
 * Filter for the options of a picker: every typed word must occur in the
 * search text of an option, in any order.
 *
 * @param searchTexts - By the `value` of the option, in lower case
 */
export function filterByWords(
  searchTexts: ReadonlyMap<string, string>,
): OptionsFilter {
  return ({ options, search, limit }) => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return (options as ComboboxParsedItem[])
      .filter((option) => {
        if (!("value" in option)) return false;
        const haystack = searchTexts.get(option.value) ?? "";
        return words.every((word) => haystack.includes(word));
      })
      .slice(0, limit);
  };
}

interface PropertySelectOptions {
  /** Options; `value` is what the property stores, `label` what the input shows. */
  items: readonly ComboboxItem[];
  /** Text an option is found by; every typed word must occur in it. */
  searchText(item: ComboboxItem): string;
  /** The stored value, or `null`. */
  value: string | null;
  /**
   * The stored value when it is not one of `items` (stale or invalid). It
   * stays selected, shown as is, until the user picks an option.
   */
  staleValue?: string;
  /** Shown when the search matches no option. */
  nothingFound: string;
  onChange?: (value: string | null) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

/**
 * Behaviour of a picker with a fixed list of options (CONTROLLEDVOCABULARY) on
 * a searchable Mantine `Select`. The picker for OBJECT behaves the same, but
 * the server searches for it (`useObjectSearch`):
 *
 * - Search matches every typed word anywhere in the option's search text
 *   (`zinc oleate`, `cdse`).
 * - Enter picks the only remaining match without arrow keys; with a
 *   highlighted option Mantine selects that one.
 * - Clearing: the clear button, or emptying the input and leaving it (the
 *   clear button is mouse-only). Also for mandatory fields: a missing
 *   mandatory value is a form-level error. Clicking the selected option does
 *   not deselect it.
 * - A stored value that is no option is kept selected and shown as text, so
 *   the user sees what is stored; nothing is written until they pick.
 */
export function usePropertySelect({
  items,
  searchText,
  value,
  staleValue,
  nothingFound,
  onChange,
  onFocus,
  onBlur,
}: PropertySelectOptions) {
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState(false);

  const data = useMemo<ComboboxItem[]>(
    () =>
      staleValue !== undefined &&
      !items.some((item) => item.value === staleValue)
        ? [{ value: staleValue, label: staleValue }, ...items]
        : [...items],
    [items, staleValue],
  );
  const selected = staleValue ?? value;
  const searchTexts = useMemo(
    () =>
      new Map(data.map((item) => [item.value, searchText(item).toLowerCase()])),
    [data, searchText],
  );

  const filter = filterByWords(searchTexts);

  function pick(next: string | null) {
    if (next !== null && next === selected) return;
    onChange?.(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || search.trim() === "") return;
    const current = data.find((item) => item.value === selected);
    if (current?.label === search) return;
    if (event.currentTarget.getAttribute("aria-activedescendant")) return;
    const matches = filter({ options: data, search, limit: 2 });
    if (matches.length === 1 && "value" in matches[0]) {
      event.preventDefault();
      setSearch(matches[0].label);
      pick(matches[0].value);
      setOpened(false);
    }
  }

  return {
    data,
    value: selected,
    onChange: pick,
    onFocus,
    searchValue: search,
    onSearchChange: setSearch,
    onBlur: () => {
      // Mantine restores the label when the search is emptied; an empty
      // input on blur means "unset", so keyboard users can clear too.
      if (selected !== null && search.trim() === "") onChange?.(null);
      onBlur?.();
    },
    onKeyDown: handleKeyDown,
    dropdownOpened: opened,
    onDropdownOpen: () => setOpened(true),
    onDropdownClose: () => setOpened(false),
    filter,
    searchable: true,
    clearable: true,
    allowDeselect: false,
    autoComplete: "off",
    spellCheck: false,
    ...pickerListProps(nothingFound),
  };
}
