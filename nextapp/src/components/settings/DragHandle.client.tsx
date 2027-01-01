"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconGripVertical } from "@tabler/icons-react";

export interface DragHandleProps {
  /** Id of the row, which `useRowDrag` gives back. */
  id: string;
  /** What moves, for screen readers. */
  name: string;
  onStep: (step: -1 | 1) => void;
}

/** Handle to drag a row of a table, also with the arrow keys. */
export function DragHandle({ id, name, onStep }: DragHandleProps) {
  return (
    <Tooltip label="Drag, or press ↑ or ↓" openDelay={500} withArrow>
      <ActionIcon
        component="div"
        role="button"
        tabIndex={0}
        draggable
        variant="subtle"
        color="gray"
        aria-label={`Move ${name}`}
        data-handle={id}
        style={{ cursor: "grab" }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          // The page would scroll.
          event.preventDefault();
          onStep(event.key === "ArrowUp" ? -1 : 1);
        }}
      >
        <IconGripVertical size={16} aria-hidden />
      </ActionIcon>
    </Tooltip>
  );
}
