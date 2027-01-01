import { useWindowEvent } from "@mantine/hooks";
import { useRef, useState } from "react";

const hasFiles = (event: DragEvent) =>
  event.dataTransfer?.types.includes("Files") ?? false;

/** Whether files from the computer are being dragged over the page. */
export function useFileDrag(): boolean {
  const [dragging, setDragging] = useState(false);
  // Each element reports for itself that the pointer enters and leaves.
  const depth = useRef(0);

  function update(next: number) {
    depth.current = Math.max(next, 0);
    setDragging(depth.current > 0);
  }

  useWindowEvent("dragenter", (event) => {
    if (hasFiles(event)) update(depth.current + 1);
  });
  useWindowEvent("dragleave", (event) => {
    if (hasFiles(event)) update(depth.current - 1);
  });
  // Only after the event, or the area would be gone before it gets the files.
  useWindowEvent("drop", () => setTimeout(() => update(0)), { capture: true });
  return dragging;
}
