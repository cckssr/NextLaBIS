import { useEffect, useRef, type DragEvent as ReactDragEvent } from "react";

import { describePaths } from "@/lib/files/severalFiles";
import classes from "./useFileRowDrag.module.css";

/** Not text, or a text field would take the path. */
const DATA_TYPE = "application/x-nextlabis-files";

/** Props of an element on which files can be dropped to move into a folder. */
export const dropFolderProps = (folder: string) => ({
  className: classes.target,
  "data-drop-folder": folder,
});

const findTarget = (event: DragEvent) =>
  event.target instanceof Element
    ? event.target.closest<HTMLElement>("[data-drop-folder][data-drop]")
    : null;

/**
 * Moves files by dragging them on a folder. The folders can be anywhere on the
 * page, such as in the tree next to the list: they only need `dropFolderProps`.
 * Those into which the files can go are marked while they are dragged.
 *
 * @returns Starts the drag of these files, in `onDragStart` of their handle
 */
export function useFileRowDrag(
  onDrop: (paths: readonly string[], folder: string) => void,
) {
  /** Ends the drag; the browser does not tell if the handle has gone. */
  const stop = useRef<() => void>(null);
  useEffect(() => () => stop.current?.(), []);

  return function startDrag(
    event: ReactDragEvent,
    paths: readonly string[],
    targets: readonly string[],
  ) {
    stop.current?.();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(DATA_TYPE, "");
    const image = document.createElement("div");
    image.className = classes.image;
    image.textContent = describePaths(paths);
    document.body.append(image);
    event.dataTransfer.setDragImage(image, -12, 12);
    // The browser has its picture of it then.
    setTimeout(() => image.remove());

    const possible = new Set(targets);
    const elements = [
      ...document.querySelectorAll<HTMLElement>("[data-drop-folder]"),
    ].filter(({ dataset }) => possible.has(dataset.dropFolder!));
    const showTarget = (over: HTMLElement | null) =>
      elements.forEach((element) => {
        element.dataset.drop = element === over ? "over" : "possible";
      });
    showTarget(null);

    const listening = new AbortController();
    const { signal } = listening;
    stop.current = () => {
      listening.abort();
      elements.forEach((element) => delete element.dataset.drop);
    };
    document.addEventListener(
      "dragover",
      (over) => {
        const target = findTarget(over);
        showTarget(target);
        if (!target) return;
        // Allows dropping here.
        over.preventDefault();
        if (over.dataTransfer) over.dataTransfer.dropEffect = "move";
      },
      { signal },
    );
    document.addEventListener(
      "drop",
      (drop) => {
        const folder = findTarget(drop)?.dataset.dropFolder;
        stop.current?.();
        if (folder === undefined) return;
        drop.preventDefault();
        onDrop(paths, folder);
      },
      { signal },
    );
    document.addEventListener("dragend", () => stop.current?.(), { signal });
  };
}
