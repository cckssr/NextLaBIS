"use client";

import { Button, Popover, Text } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useRef, useState } from "react";

import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { formatDateForDisplay } from "@/lib/properties/format/dateTime";
import { formatNumberForDisplay } from "@/lib/properties/format/numberFormat";
import {
  formatFilterValue,
  type FilterField,
} from "@/lib/search/searchFilters";
import { FilterEditor, type FilterEditorProps } from "./FilterEditor.client";

/** A longer value is cut off; the inputs show all of it. */
const MAX_WIDTH = 260;

export interface FilterPillProps extends Pick<
  FilterEditorProps,
  "onLoadChoices"
> {
  field: FilterField;
  /** As in `SearchFilter`; empty for a filter that is just being added. */
  value: string;
  onChange: (value: string) => void;
  /** Also if a new filter is closed without a value. */
  onRemove: () => void;
}

/**
 * One filter on one line: what it is about and its value. A click opens the
 * inputs to change it, the cross removes it. A new filter starts with them.
 *
 * Client Component: the inputs open and close.
 */
export function FilterPill({
  field,
  value,
  onChange,
  onRemove,
  onLoadChoices,
}: FilterPillProps) {
  const locale = useDisplayLocale();
  const [isOpen, setIsOpen] = useState(value === "");
  const button = useRef<HTMLButtonElement>(null);
  const text =
    value &&
    formatFilterValue(
      field,
      value,
      (day) => formatDateForDisplay(day, locale),
      (number) => formatNumberForDisplay(number, locale),
    );

  function handleClose() {
    setIsOpen(false);
    if (!value) onRemove();
  }

  return (
    <Popover
      opened={isOpen}
      onChange={(opened) => !opened && handleClose()}
      position="bottom-start"
      width="min(420px, calc(100vw - 32px))"
      shadow="md"
      trapFocus
      returnFocus
    >
      <Button.Group maw={MAX_WIDTH}>
        {/* The filter; it opens the inputs. */}
        <Popover.Target>
          <Button
            ref={button}
            size="xs"
            variant="default"
            miw={0}
            px="xs"
            title={text || undefined}
            onClick={() => (isOpen ? handleClose() : setIsOpen(true))}
          >
            <Text span inherit truncate>
              <Text span inherit c="dimmed">
                {field.label}
                {text && ": "}
              </Text>
              {text}
            </Text>
          </Button>
        </Popover.Target>
        <Button
          size="xs"
          variant="default"
          px={6}
          flex="none"
          aria-label={`Remove filter ${field.label}`}
          onClick={onRemove}
        >
          <IconX size={14} aria-hidden />
        </Button>
      </Button.Group>
      <Popover.Dropdown>
        <FilterEditor
          field={field}
          value={value}
          onLoadChoices={onLoadChoices}
          onApply={(next) => {
            setIsOpen(false);
            // A new filter was opened from the menu, which is gone.
            button.current?.focus();
            if (next === null) onRemove();
            else if (next !== value) onChange(next);
          }}
        />
      </Popover.Dropdown>
    </Popover>
  );
}
