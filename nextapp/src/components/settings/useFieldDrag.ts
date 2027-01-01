import { useState, type DragEvent } from "react";

import { moveField, type EditedSection } from "@/lib/masterdata/fieldEditor";

const closest = (target: EventTarget, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;

/** Where the property goes if it is dropped now. */
export interface FieldDropPlace {
  sectionId: string;
  /** The property next to it; without one, it becomes the first. */
  besideCode?: string;
  isBelow: boolean;
}

/**
 * Sorts the properties of a type by dragging them, also into another section.
 * They move only when they are dropped: a row that changes the section is
 * another element, and the browser forgets a drag whose element is gone. Rows
 * carry `data-field`, their handles `data-handle`, and sections
 * `data-section`.
 *
 * @returns The code of the dragged property, where it would go, and the
 *   handlers for the table
 */
export function useFieldDrag(
  sections: EditedSection[],
  onChange: (sections: EditedSection[]) => void,
) {
  const [draggedCode, setDraggedCode] = useState<string | null>(null);
  const [place, setPlace] = useState<FieldDropPlace | null>(null);

  const sectionOf = (code: string) =>
    sections.find(({ fields }) =>
      fields.some(({ assignment }) => assignment.propertyType.code === code),
    );

  function findPlace(event: DragEvent, code: string): FieldDropPlace | null {
    const sectionId = closest(event.target, "[data-section]")?.dataset.section;
    if (sectionId === undefined) return null;
    const own = sectionOf(code);
    const isLocked = own?.fields.find(
      ({ assignment }) => assignment.propertyType.code === code,
    )?.assignment.managedInternally;
    if (isLocked && own?.id !== sectionId) return null;
    const row = closest(event.target, "tr");
    const besideCode = row?.dataset.field;
    if (!row || besideCode === undefined) return { sectionId, isBelow: true };
    if (besideCode === code) return null;
    const { top, height } = row.getBoundingClientRect();
    return { sectionId, besideCode, isBelow: event.clientY > top + height / 2 };
  }

  function handleDragStart(event: DragEvent) {
    const code = closest(event.target, "[data-handle]")?.dataset.handle;
    if (code === undefined) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", code);
    const row = closest(event.target, "tr");
    if (row) event.dataTransfer.setDragImage(row, 16, 16);
    setDraggedCode(code);
  }

  function handleDragOver(event: DragEvent) {
    if (draggedCode === null) return;
    const next = findPlace(event, draggedCode);
    // Allows dropping here.
    if (next) event.preventDefault();
    const isSame =
      next?.sectionId === place?.sectionId &&
      next?.besideCode === place?.besideCode &&
      next?.isBelow === place?.isBelow;
    if (!isSame) setPlace(next);
  }

  function handleDrop(event: DragEvent) {
    const to = draggedCode === null ? null : findPlace(event, draggedCode);
    if (draggedCode === null || !to) return;
    event.preventDefault();
    const codes = (sections.find(({ id }) => id === to.sectionId)?.fields ?? [])
      .map(({ assignment }) => assignment.propertyType.code)
      .filter((code) => code !== draggedCode);
    const index =
      to.besideCode === undefined
        ? 0
        : codes.indexOf(to.besideCode) + Number(to.isBelow);
    onChange(moveField(sections, draggedCode, to.sectionId, index));
    handleDragEnd();
  }

  function handleDragEnd() {
    setDraggedCode(null);
    setPlace(null);
  }

  return {
    draggedCode,
    place,
    dragHandlers: {
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      onDragEnd: handleDragEnd,
    },
  };
}
