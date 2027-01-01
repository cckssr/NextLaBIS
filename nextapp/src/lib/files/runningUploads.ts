import { OpenbisError } from "@/lib/openbis/OpenbisError";

// When the browser cancels an upload, the last part can still be on its way to
// openBIS. Without waiting for it, it would bring back the file that was just
// removed, and nobody would ever remove it again.

/** What the server still does for each upload, by its id. */
const running = new Map<string, Set<Promise<unknown>>>();

/** Uploads that take no more parts. */
const discarded = new Set<string>();

/** Far longer than a part can take to arrive. */
const REMEMBER_MS = 10 * 60_000;

/**
 * Does something for an upload, unless it was discarded.
 *
 * @throws OpenbisError `notFound` if it was
 */
export async function runForUpload<T>(
  uploadId: string,
  work: () => Promise<T>,
): Promise<T> {
  if (discarded.has(uploadId))
    throw new OpenbisError("notFound", "The upload was discarded");
  const task = work();
  const tasks = running.get(uploadId) ?? new Set();
  running.set(uploadId, tasks.add(task));
  try {
    return await task;
  } finally {
    tasks.delete(task);
    if (tasks.size === 0) running.delete(uploadId);
  }
}

/** Takes no more parts of an upload, and waits for those on their way. */
export async function stopUpload(uploadId: string): Promise<void> {
  discarded.add(uploadId);
  setTimeout(() => discarded.delete(uploadId), REMEMBER_MS).unref();
  await Promise.allSettled(running.get(uploadId) ?? []);
}
