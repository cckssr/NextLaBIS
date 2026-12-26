/**
 * Objects the user created in the app. They live in the memory of the server
 * until it restarts, so that their pages, lists, and links work in Phase 1.
 */
import type { OpenbisObjectDetail } from "@/lib/model/OpenBISModel";

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockCreatedObjects?: OpenbisObjectDetail[];
};

/** Oldest first; empty in Storybook and after a start. */
export const createdObjects: OpenbisObjectDetail[] =
  (holder.mockCreatedObjects ??= []);
