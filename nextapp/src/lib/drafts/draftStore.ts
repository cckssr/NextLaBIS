/**
 * Local storage of drafts in the browser. The only place that knows the
 * storage library. Every call can fail, e.g. in private windows or when the
 * disk is full.
 *
 * Drafts are in IndexedDB. A page that is being left cannot wait for it, and
 * browsers drop such a write now and then; `writeDraftOnLeave` uses
 * localStorage instead, which writes at once. A draft there is always newer
 * than the one in IndexedDB, because every other write removes it.
 *
 * Drafts are stored unencrypted, and browsers may delete them.
 */
import {
  createStore,
  del,
  delMany,
  entries,
  get,
  promisifyRequest,
} from "idb-keyval";

/** Created on first use: IndexedDB does not exist on the server. */
let store: ReturnType<typeof createStore> | undefined;

function getStore() {
  store ??= createStore("nextlabis-drafts", "drafts");
  return store;
}

const LEAVE_PREFIX = "nextlabis-draft:";

export async function readDraft(key: string): Promise<unknown> {
  const left = localStorage.getItem(LEAVE_PREFIX + key);
  if (left !== null) return JSON.parse(left);
  return get(key, getStore());
}

/** Writes before the page is gone. The draft has to survive JSON. */
export function writeDraftOnLeave(key: string, draft: unknown): void {
  localStorage.setItem(LEAVE_PREFIX + key, JSON.stringify(draft));
}

export async function writeDraft(key: string, draft: unknown): Promise<void> {
  localStorage.removeItem(LEAVE_PREFIX + key);
  await getStore()("readwrite", (objects) => {
    objects.put(draft, key);
    // Not `set`: an explicit commit shortens the time in which leaving the
    // page loses the write.
    objects.transaction.commit();
    return promisifyRequest(objects.transaction);
  });
}

export async function deleteDraft(key: string): Promise<void> {
  localStorage.removeItem(LEAVE_PREFIX + key);
  await del(key, getStore());
}

/** Deletes every draft `isExpired` accepts, also those of other entities. */
export async function deleteExpiredDrafts(
  isExpired: (draft: unknown) => boolean,
): Promise<void> {
  for (const name of Object.keys(localStorage)) {
    if (!name.startsWith(LEAVE_PREFIX)) continue;
    if (isExpired(JSON.parse(localStorage.getItem(name) ?? "null"))) {
      localStorage.removeItem(name);
    }
  }
  const expired = (await entries(getStore()))
    .filter(([, draft]) => isExpired(draft))
    .map(([key]) => key);
  if (expired.length > 0) await delMany(expired, getStore());
}
