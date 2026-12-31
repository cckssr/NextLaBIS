import type { FocusEvent, MouseEvent } from "react";

const selectAll = (
  event: FocusEvent<HTMLInputElement> | MouseEvent<HTMLInputElement>,
) => event.currentTarget.select();

/**
 * For a searchable `Select`: typing replaces the name of the current choice.
 * A click needs its own handler, as it moves the cursor after the focus.
 */
export const SELECT_ALL_PROPS = { onFocus: selectAll, onClick: selectAll };
