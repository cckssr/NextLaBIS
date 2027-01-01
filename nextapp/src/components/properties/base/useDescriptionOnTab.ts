import { useEffect, useState, type RefObject } from "react";

interface DescriptionOnTabOptions {
  /** An element inside the field. */
  ref: RefObject<HTMLElement | null>;
  /** Id of the input; without it, nothing happens. */
  inputId: string | undefined;
  description: string;
}

/**
 * Whether the Tab key has led into the field around `ref`, until the focus
 * leaves it or Escape is pressed. A click does not count: with the mouse, the
 * description would only cover the field above. Screen readers get it as the
 * description of the input.
 */
export function useDescriptionOnTab({
  ref,
  inputId,
  description,
}: DescriptionOnTabOptions): boolean {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const field = ref.current?.closest<HTMLElement>("[data-mode]");
    if (!field || inputId === undefined) return;

    // Mantine sets `aria-describedby` for hint and error itself (decision 17).
    const describeInput = () =>
      document
        .getElementById(inputId)
        ?.setAttribute("aria-description", description);
    describeInput();

    const isInside = (target: EventTarget | null) =>
      target instanceof Node && field.contains(target);

    // Tab is pressed in the field before and released in this one.
    let hasEntered = false;
    const listeners = new AbortController();
    const { signal } = listeners;
    field.addEventListener(
      "focusin",
      (event) => {
        if (isInside(event.relatedTarget)) return;
        hasEntered = true;
        // An input that loads late, such as the rich text editor.
        describeInput();
      },
      { signal },
    );
    field.addEventListener(
      "keyup",
      (event) => {
        if (hasEntered && event.key === "Tab") setIsShown(true);
        // With Shift+Tab, Shift can be released first.
        if (event.key !== "Shift") hasEntered = false;
      },
      { signal },
    );
    field.addEventListener("pointerup", () => (hasEntered = false), { signal });
    field.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") setIsShown(false);
      },
      { signal },
    );
    field.addEventListener(
      "focusout",
      (event) => {
        if (isInside(event.relatedTarget)) return;
        hasEntered = false;
        setIsShown(false);
      },
      { signal },
    );
    return () => listeners.abort();
  }, [ref, inputId, description]);

  return isShown && inputId !== undefined;
}
