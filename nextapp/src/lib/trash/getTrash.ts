import { runAsUser } from "@/lib/auth/getSession";
import { fetchTrash } from "@/lib/openbis/fetchTrash";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getTrashMock } from "./mockProvider";
import type { TrashEntry } from "./trash";

/**
 * Get what is in the trash, the latest first. Administrators see everything
 * from their spaces, other users what they have deleted themselves.
 */
export const getTrash = async (): Promise<TrashEntry[]> =>
  getOpenbisServer() ? runAsUser(fetchTrash) : getTrashMock();
