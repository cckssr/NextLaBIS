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

The window between step 2 and the write remains (no compare-and-set on the server). It can be closed only with a server-side check (custom AS service or the v3 transaction API, `beginTransaction`/`commitTransaction`, enabled on this instance but not tested here). Note: `modificationDate` alone causes false alarms, because the ELN, `properties: {}` updates and the dynamic-property recalculation all bump it; the per-property comparison in step 4 filters those out.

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
