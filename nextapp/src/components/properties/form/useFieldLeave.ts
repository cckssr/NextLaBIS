import { useCallback, useRef, type FocusEvent } from "react";

import { afterPointerPress } from "../shared/afterPointerPress";

/**
 * Handlers for the box around a field that tell when the user has left it.
 *
 * A blur alone is not enough: the focus may move within the field, also into
 * its calendar or list, which React renders elsewhere in the document but
 * whose focus events arrive here. Switching to another window, e.g. to look
 * up a value, does not count either.
 */
export function useFieldLeave(onLeave: (fieldKey: string) => void) {
  const focusedKey = useRef<string | null>(null);

  return useCallback(
    (fieldKey: string) => ({
      onFocus: () => {
        focusedKey.current = fieldKey;
      },
      onBlur: ({ currentTarget: box }: FocusEvent<HTMLElement>) => {
        focusedKey.current = null;
        afterPointerPress(() =>
          // The next element has the focus only after the blur.
          setTimeout(() => {
            const isBack = focusedKey.current === fieldKey;
            const hasFocus = box.contains(document.activeElement);
            // Discarding or saving replaces the field.
            if (isBack || hasFocus || !box.isConnected) return;
            onLeave(fieldKey);
          }),
        );
      },
    }),
    [onLeave],
  );
}
