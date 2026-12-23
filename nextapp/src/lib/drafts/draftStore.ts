/**
 * Local storage of drafts in the browser (IndexedDB). The only place that
 * knows the storage library. Every call can fail, e.g. in private windows or
 * when the disk is full.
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

export async function readDraft(key: string): Promise<unknown> {
  return get(key, getStore());
}

export async function writeDraft(key: string, draft: unknown): Promise<void> {
  await getStore()("readwrite", (objects) => {
    objects.put(draft, key);
    // Not `set`: without an explicit commit the browser drops the write when
    // the page is closed or reloaded right after it.
    objects.transaction.commit();
    return promisifyRequest(objects.transaction);
  });
}

export async function deleteDraft(key: string): Promise<void> {
  await del(key, getStore());
}

/** Deletes every draft `isExpired` accepts, also those of other entities. */
export async function deleteExpiredDrafts(
  isExpired: (draft: unknown) => boolean,
): Promise<void> {
  const expired = (await entries(getStore()))
    .filter(([, draft]) => isExpired(draft))
    .map(([key]) => key);
  if (expired.length > 0) await delMany(expired, getStore());
}
