"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconGripVertical } from "@tabler/icons-react";
import type { DragEvent } from "react";

export interface FileDragHandleProps {
  /** Name of the file or folder. */
  name: string;
  onDragStart: (event: DragEvent) => void;
  /** Without dragging: asks for the folder. */
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Handle to drag a file or folder into another folder. A click, or the Enter
 * key, does the same with a dialog.
 */
export function FileDragHandle({
  name,
  onDragStart,
  onClick,
  disabled = false,
}: FileDragHandleProps) {
  return (
    <Tooltip
      label="Drag to a folder, or click to choose one"
      openDelay={500}
      withArrow
    >
      {/* Firefox does not drag a `button`. */}
      <ActionIcon
        component="div"
        role="button"
        tabIndex={0}
        size="sm"
        // On a phone, the name needs the room; the menu has the same dialog.
        visibleFrom="xs"
        variant="subtle"
        color="gray"
        aria-label={`Move ${name}`}
        aria-disabled={disabled || undefined}
        draggable={!disabled}
        onDragStart={onDragStart}
        onClick={disabled ? undefined : onClick}
        onKeyDown={(event) => {
          if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
          // The page would scroll.
          event.preventDefault();
          onClick();
        }}
        style={{ cursor: disabled ? "default" : "grab" }}
      >
        <IconGripVertical size={16} aria-hidden />
      </ActionIcon>
    </Tooltip>
  );
}
