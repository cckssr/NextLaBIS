# Writing, conflicts, deletion, freeze

AP5 of the API spike, against openBIS 7.1.0. Script: `npm run write-conflicts` (`src/writeConflicts.ts`); captures `captures/write/NN-<step>.json`, summary `captures/write/_summary.json`. Seed objects are only updated and restored; deletions are confirmed only for objects the script creates (`SPIKE_DEL_*`, `SPIKE_RIGHTS_*`).

## Concurrent updates (issue #485)

Two sessions, `admin` and `spike_user` (USER on SPIKE_A), load `SPIKE_OBJ_ALL` (same `modificationDate`), then both write.

| Case | Result | Capture |
| --- | --- | --- |
| Same property (`SPIKE_VARCHAR`) | both calls succeed; the last write wins (`"written by spike_user"`); no error, no warning | `05-conflict-same-result.json` |
| Different properties (`SPIKE_INTEGER` by admin, `SPIKE_REAL` by spike_user) | both values are kept, because `updateSamples` changes only the properties it sends | `08-conflict-diff-result.json` |
| `modificationDate` | changes on **every** update, also for `properties: {}` and for writing an unchanged value; epoch ms with ms resolution; `modifier` is the last writer | `_summary.json` (`modificationDate-per-update`) |
| Version / lock field | none. `SampleUpdate` has no version field (DTO fields: sampleId, freeze*, experimentId, projectId, spaceId, tagIds, containerId, componentIds, parentIds, childIds, relationships, attachments, metaData, immutableData); `executeOperations` options have none either. An unknown field (`version: 5`) is **silently ignored** | `09-update-with-unknown-version-field.json` |

The server has no optimistic locking: it never rejects a stale write.

ELN behaviour (AP4, `captures/eln/save-requests.json`): the ELN sends **all** properties of the object on save, so it overwrites changes that someone else made to other properties in the meantime. A partial update from NextLaBIS (only the changed properties) is safe against the ELN for other properties, but an ELN save after a NextLaBIS save reverts the NextLaBIS change if the ELN form was opened earlier.

### Recommended detection for #485

Cheapest reliable check, client-side, without server changes:

1. On load, keep `modificationDate` and the loaded property values.
2. Before saving, `getSamples` again (`properties` + `modifier`; one call).
3. If `modificationDate` is unchanged: save only the changed properties.
4. If it changed: compare per property. Properties the user did not touch are irrelevant (a partial update keeps the newer server value). For each property the user changed, conflict = server value ≠ loaded value. No conflict → save; conflict → show "changed by `<modifier>` at `<modificationDate>`" with both values.

The window between step 2 and the write remains (no compare-and-set on the server). The V3 transaction API does not close it on this instance (see "Atomic check and save"); a custom AS service would. Note: `modificationDate` alone causes false alarms, because the ELN, `properties: {}` updates and the dynamic-property recalculation all bump it; the per-property comparison in step 4 filters those out.

### Atomic check and save

Script: `npm run transaction-test` (`src/transactionTest.ts`), captures `captures/transaction/`, `captures-2010/transaction/`. Object X is `SPIKE_TX_OBJ`, created and deleted by the script. Sessions A = `admin`, B = `spike_user`.

Transaction API (7.1 only). Configuration (read only, `captures/transaction/_server-config.json`): `api.v3.transaction.enabled = true`, the interactive session key and the coordinator key are set in the AS `service.properties`; timeout, finisher interval and count limit are commented out (defaults 3600 s inactivity, 600 s, 10). The key was used only inside the test process and is masked as `<TX_KEY>`; `beginTransaction` with a wrong key fails with "Invalid interactive session key". Calls go to `/openbis/openbis/rmi-transaction-coordinator.json` (`beginTransaction(txId, token, key)`, `executeOperation(txId, token, key, "application-server", method, params)`, `commitTransaction`, `rollbackTransaction`), as the JS facade does.

| Case | Result (run) | Capture |
| --- | --- | --- |
| Commit at all | **every commit fails**: "Commit transaction '…' failed." The AS log shows the cause: `prepared transactions are disabled. Hint: Set max_prepared_transactions to a nonzero value.` The coordinator uses two-phase commit (PostgreSQL `PREPARE TRANSACTION`); this database has `max_prepared_transactions = 0`. The coordinator then rolls back | `case1-commit.json`, `_server-config.json` |
| 1. A begins, reads X; B updates X outside; A updates X in the transaction; A commits | read takes no lock: B's update returns after 0.7 s; A's update in the transaction succeeds (no check against B's change); commit fails (above), B's value stays. With working commits A would have overwritten B silently (inferred: READ COMMITTED, no version check, A's update did not fail) | `case1-*.json` |
| 2. A begins, updates X in the transaction (row lock); B updates X outside | B **waits** (still pending after 20 s, no error) until A's transaction ends (here: the failed commit's rollback), then B's update succeeds (20.4 s in total); B's read during A's transaction returns the old value; A's read inside the transaction sees its own change | `case2-*.json` |
| 3. A begins, updates X and does not commit | B reads the old value; B's update waits (pending after 20 s) and goes through right after A's `rollbackTransaction`; a second rollback of the same id returns without error | `case3-*.json` |
| Abandoned transaction timeout | not waited for (default 3600 s inactivity, then rollback by the finisher every 600 s). An abandoned transaction keeps its row locks until then, so other writers (ELN, API) hang on that object | `_server-config.json` (read, not run) |
| Left open at the end | none: every transaction id the script began was rolled back again, `pg_prepared_xacts` = 0 | `_summary.json` (`finalRollbacks`), `_server-config.json` |

Enabling commits needs `max_prepared_transactions > 0` in PostgreSQL (database configuration and restart); that was not changed. Even then, the transaction gives a lock, not a compare-and-set: the check must be done inside the transaction after the lock is taken (e.g. write first, then read and compare, roll back on conflict), and a lock held by a crashed client blocks every writer of that object for up to an hour.

Without the transaction API (both versions, run): one `executeOperations` call can hold a `GetSamplesOperation` and an `UpdateSamplesOperation` (`executeInOrder: true`); both run and the update is applied unconditionally, there is no operation or option that makes the update depend on the read or on `modificationDate` (`execute-operations-read-and-write.json`; `SampleUpdate` has no version field, see above). On 20.10 the coordinator endpoint does not exist (HTTP 404, `captures-2010/transaction/coordinator-probe.json`).

Conclusion: NextLaBIS cannot close the gap with built-in means. The transaction API works only on 7.x, needs the secret interactive session key on the NextLaBIS server, needs a database setting that standard installations (this one included) do not have, and would introduce long lock waits. Recommendation: accept the remaining window (milliseconds between the re-read and the write) and keep the client-side check of #485; if a hard guarantee is needed later, a small custom AS service that compares and writes in one server transaction is the remaining option (not tested), and it needs a plugin deployment on each instance.

## Atomicity

| Case | Result | Capture |
| --- | --- | --- |
| `executeOperations` with 3 `UpdateSamplesOperation`s, 3rd invalid | error of the 3rd ("Integer value 'not a number' has improper format."); **1st and 2nd are rolled back** | `10-…`, `11-executeOperations-after-failure.json` |
| `updateSamples` with 2 updates (different objects), 2nd invalid | error; 1st rolled back | `12-updateSamples-2nd-of-2-fails.json` |
| `executeOperations` with `AsynchronousOperationExecutionOptions` | returns only `executionId` (UUID); `getOperationExecutions` with summary/details shows `state` FINISHED after < 1 s; results are kept for `availabilityTime` (cache timeout 3600 s on this instance) | `13-…`, `14-…`, `15-getOperationExecutions-final.json` |

## Deletion

| Case | Result | Capture |
| --- | --- | --- |
| `deleteSamples` with reason | returns `DeletionTechId` (`techId`, sequential number); the object disappears from `get`/`search` immediately (`getSamples` → `{}`) | `17-…`, `18-…` |
| `searchDeletions` | lists the trash entries with `reason` and `deletedObjects` (permId, identifier, entity type); the seed entry `SPIKE_TRASHED` is one of them | `19-delete-searchDeletions.json` |
| `revertDeletions` | object back, same permId | `20-…`, `_summary.json` |
| `confirmDeletions` | object gone for good; confirming the same id again: "Object with DeletionTechId = [N] has not been found." | `22-…`, `23-…` |
| Delete an unknown identifier | **no error**, result `null` (nothing deleted). A client cannot tell "deleted" from "not there" by the result | `24-delete-unknown-object.json` |
| Parent with child | parent goes to the trash, the child stays and loses the parent link (`parents: 0`); after revert the link is back | `25-…`, `26-…`, `27-…` |
| Object in a frozen collection (`freezeForSamples`) | "ERROR: Operation DELETE SAMPLE is not allowed because experiment SPIKE_FROZEN_COLL is frozen." (PostgreSQL trigger text); creating an object in it: "Operation SET EXPERIMENT is not allowed …"; deleting the collection: same DELETE SAMPLE error | `29-…`–`31-…` |
| Project / space with an object | "Project 'SPIKE_DEL_PROJ' is being used. Delete all connected data first." (same for spaces); **also while the object is only in the trash**; after `confirmDeletions` the project and then the empty space can be deleted (projects and spaces have no trash) | `32-…`–`36-…` |
| `deleteSamples` as spike_user (USER) | denied, even for an object the user created: deleting needs SPACE_POWER_USER or higher | `37-delete-as-spike_user.json` |

## Freeze

`SPIKE_FROZEN` was frozen with `freeze: true` only; `SPIKE_FROZEN_PROPS` (type SPIKE_ALL_TYPES, created by this script and frozen the same way) carries properties.

| Case | Result |
| --- | --- |
| Update a property | "ERROR: Operation UPDATE PROPERTY is not allowed because sample SPIKE_FROZEN_PROPS is frozen." |
| `properties: {}` | accepted |
| Add a parent / add as child of another object | **accepted** (needs `freezeForParents` / `freezeForChildren` to be blocked); undone by the script |
| Move to another collection | **accepted**; undone by the script |
| `freeze: false` | accepted without error, but the object stays frozen (`frozen: true`) |
| Delete | "ERROR: Operation TRASH is not allowed because sample SPIKE_FROZEN is frozen." |

Freeze errors come from database triggers ("ERROR: … Where: PL/pgSQL function …"), not from the API validation; the UI should map the "is frozen" pattern, not the full text.

## Leftovers on the instance

- `SPIKE_FROZEN_COLL` with `SPIKE_DEL_IN_FROZEN_COLL` and `SPIKE_FROZEN_PROPS` stay (frozen, cannot be deleted).
- Trash entries: only `SPIKE_TRASHED` from the seed; all other deletions of this script are confirmed or reverted.
