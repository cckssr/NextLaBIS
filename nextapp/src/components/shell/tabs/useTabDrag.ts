import { useState, type DragEvent } from "react";

import type { EntityTab } from "@/lib/navigation/entityTabs";

/** The tab that an event is about; its link carries the path. */
function findTab(target: EventTarget): HTMLElement | null {
  return target instanceof Element ? target.closest("li") : null;
}

function hrefOf(tab: HTMLElement | null): string | undefined {
  return tab?.querySelector<HTMLElement>("[data-tab]")?.dataset.tab;
}

export interface UseTabDragOptions {
  tabs: EntityTab[];
  onMove: (href: string, index: number) => void;
  /** The tab was dropped in the row. */
  onDrop: (href: string) => void;
}

/**
 * Sorts the tabs by dragging. The browser drags the link itself, so it can
 * also be dropped outside, e.g. to open the page in a new browser tab; the
 * order is then as it was before.
 *
 * @returns The path of the dragged tab, and the handlers for the row
 */
export function useTabDrag({ tabs, onMove, onDrop }: UseTabDragOptions) {
  const [dragged, setDragged] = useState<{
    href: string;
    startIndex: number;
  } | null>(null);

  function handleDragStart(event: DragEvent) {
    const href = hrefOf(findTab(event.target));
    if (href === undefined) return;
    event.dataTransfer.effectAllowed = "copyMove";
    setDragged({
      href,
      startIndex: tabs.findIndex((tab) => tab.href === href),
    });
  }

  function handleDragOver(event: DragEvent) {
    if (!dragged) return;
    // Allows dropping here.
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const over = findTab(event.target);
    if (!over) return;
    const from = tabs.findIndex((tab) => tab.href === dragged.href);
    const to = tabs.findIndex((tab) => tab.href === hrefOf(over));
    if (to === -1 || to === from) return;
    // Only past its middle, or tabs of different widths would swap forever.
    const { left, width } = over.getBoundingClientRect();
    const isPastMiddle =
      to > from
        ? event.clientX > left + width / 2
        : event.clientX < left + width / 2;
    if (isPastMiddle) onMove(dragged.href, to);
  }

  function handleDrop(event: DragEvent) {
    if (!dragged) return;
    // The browser would open the link.
    event.preventDefault();
    onDrop(dragged.href);
  }

  function handleDragEnd(event: DragEvent) {
    if (dragged && event.dataTransfer.dropEffect !== "move") {
      onMove(dragged.href, dragged.startIndex);
    }
    setDragged(null);
  }

  return {
    draggedHref: dragged?.href,
    dragHandlers: {
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      onDragEnd: handleDragEnd,
    },
  };
}
