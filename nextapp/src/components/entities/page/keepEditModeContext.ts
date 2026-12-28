import { createContext } from "react";

/**
 * Tells the page that a version of its entity differs only by something that is
 * no part of the edit mode, such as a comment. Loading that version then does
 * not start the edit mode over, so unsaved changes stay. `null` outside of an
 * entity page.
 *
 * @param modificationDate Of the new version, in milliseconds
 */
export const KeepEditModeContext = createContext<
  ((modificationDate: number) => void) | null
>(null);
