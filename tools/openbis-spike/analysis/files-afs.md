# Files of an object: AFS

AP9 of the API spike (optional, time-boxed). Script: `npm run afs-files` (`src/afsFiles.ts`), result `captures/afs/_files.json`.

## Approach

AFS (`/afs-server/api` on the openBIS origin) is not JSON-RPC: parameters are URL-encoded, results JSON or plain text, and file contents use a binary chunk format. The script therefore runs the instance's own facade `/openbis/resources/api/v3/afs/server-data-store-facade.js` (`DataStoreServer`) in a headless Chromium page on the openBIS origin, with the AS session token (`setSession`). The owner of the files is the object permId.

## Result on SPIKE_OBJ_ALL

| Call | Result |
| --- | --- |
| `list(owner, "/", true)` | entries `{ owner, path, name, directory, size, lastModifiedTime }`; shows `/spike-dir` from the AP2 probe |
| `write(owner, "/spike-dir/hello-afs.txt", 0, bytes)` | `true`; the file appears in `list` with its size |
| `read(owner, file, 0, size)` | the content |
| `write` at offset = size (append) | `true` |
| `read(owner, file, 0, 1000)` on a 37-byte file | error "Expected to read 1000 bytes but was only 37": reads must not go past the end (use `size` from `list`) |
| `free(owner, "/")` | `{ free, total }` bytes of the store |
| `delete(owner, file, false)` | `true`; gone from `list` (the facade's delete works; a hand-made POST in AP2 was refused with "Invalid HTTP method") |
| `searchDataSets` for the object (AS) | **0 datasets**: AFS files are not visible as datasets in the AS API |

Some facade methods return `{ promise, abortFn }` instead of a promise.

## Consequences (B6)

- In 7.1 the files of an object live in AFS, addressed by object permId + path, not in DSS datasets. Listing and reading need AFS calls, not `searchDataSets`/`DataSet` entities. `OpenBISModel` should model "object files" (path, size, directory, modified time) separately from datasets.
- Phase 2 needs either the facade in the browser (simple, but a client component and the session token in the browser) or a server-side port of the chunk encoder (small: see `ChunkEncoderDecoder` in the facade).
- The internal AFS data row that blocks `createDataSets` for the same (collection, object) pair (AP2) remains: mixing DSS datasets and AFS files on one object was not resolved.
- DSS upload was not tried (time box).
