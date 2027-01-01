import { useState, type DragEvent } from "react";

const closest = (target: EventTarget, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;

/** Where the row goes if it is dropped now. */
export interface RowDropPlace {
  sectionId: string;
  /** The row next to it; without one, it becomes the first. */
  besideId?: string;
  isBelow: boolean;
}

/** Side of a row on which the line for a dragged row is. */
export const getDropSide = (place: RowDropPlace | null, id: string) =>
  place?.besideId !== id ? undefined : place.isBelow ? "below" : "above";

/**
 * Sorts the rows of a table by dragging them, also into another section. They
 * move only when they are dropped: a row that changes the section is another
 * element, and the browser forgets a drag whose element is gone. Rows carry
 * `data-field`, their handles `data-handle`, and sections `data-section`.
 *
 * @param canMoveTo Whether a row may go into a section. Keeps rows from being
 *   dropped where they do not belong.
 * @returns The dragged row, where it would go, and the handlers for the table
 */
export function useRowDrag(
  onMove: (id: string, place: RowDropPlace) => void,
  canMoveTo: (id: string, sectionId: string) => boolean = () => true,
) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [place, setPlace] = useState<RowDropPlace | null>(null);

  function findPlace(event: DragEvent, id: string): RowDropPlace | null {
    const sectionId = closest(event.target, "[data-section]")?.dataset.section;
    if (sectionId === undefined || !canMoveTo(id, sectionId)) return null;
    const row = closest(event.target, "tr");
    const besideId = row?.dataset.field;
    if (!row || besideId === undefined) return { sectionId, isBelow: true };
    if (besideId === id) return null;
    const { top, height } = row.getBoundingClientRect();
    return { sectionId, besideId, isBelow: event.clientY > top + height / 2 };
  }

  function handleDragStart(event: DragEvent) {
    const id = closest(event.target, "[data-handle]")?.dataset.handle;
    if (id === undefined) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
    const row = closest(event.target, "tr");
    if (row) event.dataTransfer.setDragImage(row, 16, 16);
    setDraggedId(id);
  }

  function handleDragOver(event: DragEvent) {
    if (draggedId === null) return;
    const next = findPlace(event, draggedId);
    // Allows dropping here.
    if (next) event.preventDefault();
    const isSame =
      next?.sectionId === place?.sectionId &&
      next?.besideId === place?.besideId &&
      next?.isBelow === place?.isBelow;
    if (!isSame) setPlace(next);
  }

  function handleDrop(event: DragEvent) {
    const to = draggedId === null ? null : findPlace(event, draggedId);
    if (draggedId === null || !to) return;
    event.preventDefault();
    onMove(draggedId, to);
    handleDragEnd();
  }

  function handleDragEnd() {
    setDraggedId(null);
    setPlace(null);
  }

  return {
    draggedId,
    place,
    dragHandlers: {
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      onDragEnd: handleDragEnd,
    },
  };
}
