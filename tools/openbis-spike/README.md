# openBIS API spike

Time-boxed spike against a test openBIS 7.1.0 instance. It answers which API the Phase 2 adapter
(`nextapp/src/lib/openbis/`) has to speak, and records real requests and responses as fixtures.
Plan (German): https://claude.ai/artifact/XU2aJbJv6948naZa1c49kJ

Nothing here is imported by `nextapp/`. This folder has its own `package.json`; `codecCheck.ts` and the ELN scripts import from `nextapp/` read-only (codecs, Playwright).

## Layout

| Path | Content |
| --- | --- |
| `api/v3/` | JS facades served by the instance under `/openbis/resources/api/v3/` (`openbis.esm.js` + source map, AMD `openbis.js`, `config.js`, `afs/server-data-store-facade.js`) |
| `src/rpc.ts` | Minimal JSON-RPC 2.0 client with masked captures |
| `src/versionInfo.ts` | Server version → `captures/setup/` |
| `src/inventory.ts` | AP1: method inventory and diff against `@openbis/openbis.esm@6.6.0` → `inventory.md`, `inventory.json` |
| `src/seed.ts` | AP2: idempotent seed (codes prefixed `SPIKE_`) → `captures/seed/` |
| `src/readEntities.ts` | AP3: get/search per entity with empty and full fetch options → `captures/read/` |
| `src/moveTest.ts` | AP3: move an object to another collection and back → `captures/move/` |
| `src/decodeRefs.ts` | Resolves `@id` back-references in responses (test: `npm test`) |
| `src/fieldTable.ts` | AP3: field tables in `analysis/entities.md` |
| `analysis/entities.md` | AP3: API fields vs `OpenBISModel.ts`, findings B1–B10 |
| `src/propertyMatrix.ts` | AP4: property read/write matrix → `captures/props/` |
| `src/codecCheck.ts` | AP4: runs the nextapp property codecs (read-only import) against server values |
| `src/elnSession.ts`, `src/elnCapture.ts` | AP4: ELN in headless Chromium with an API session cookie (browser zone Europe/Berlin); records the save requests, the object before/after and how TIMESTAMP is shown (`ELN_TOUCH_TIMESTAMP=1`: also retype it) → `captures/eln/` |
| `src/propertyReport.ts` | AP4: case table in `analysis/properties.md` |
| `analysis/properties.md` | AP4: per data type read/write forms, errors, codec status, ELN save behaviour |
| `src/writeConflicts.ts` | AP5: concurrent updates, rollback, deletion lifecycle, freeze → `captures/write/` |
| `src/errorCatalog.ts` | AP5: groups every JSON-RPC error of the captures into `analysis/errors.md` |
| `src/sessionRights.ts` | AP6: session calls, personal access tokens, rights matrix → `captures/session/` |
| `src/elnTokenCheck.ts` | AP6: which tokens the ELN accepts in its cookie → `captures/eln/token-check*` |
| `src/serverIdentity.ts` | AP6: stable server identifiers for draft keys → `captures/session/server-identity.json` |
| `analysis/write-and-conflicts.md` | AP5: conflicts (#485), atomicity, deletion, freeze |
| `analysis/errors.md` | AP5: error format and catalogue with UI categories |
| `analysis/session-and-rights.md` | AP6: sessions, PATs, rights, ELN session sharing, draft keys |
| `src/searchCriteria.ts` | AP7: search criteria, sorting, paging, global search, object kind modifications → `captures/search/` |
| `src/bulkCost.ts` | AP7: creates 1000 objects in `SPIKE_BULK`, measures search cost, deletes them → `captures/search/_bulk-cost.json` |
| `src/elnCreate.ts` | AP8: creates an Entry, an Experimental Step and a collection in the ELN, records the requests, deletes the entities → `captures/eln/create-*` |
| `src/elnSettings.ts` | AP8: ELN settings, custom widgets, file service, installed master data → `captures/eln/_settings-summary.json` |
| `src/afsFiles.ts` | AP9: write/list/read/delete a file of an object via the AFS facade in Chromium → `captures/afs/_files.json` |
| `analysis/search-and-cost.md` | AP7: criteria, sorting, paging, global search, cost and rules of thumb |
| `analysis/eln-conventions.md` | AP8: what the ELN writes; "NextLaBIS must write like the ELN" |
| `analysis/timing.md` | Time per action of the API and the ELN, consequences for loading states |
| `analysis/files-afs.md` | AP9: files of an object in AFS |
| `src/datasetOwnership.ts` | B6: datasets of kind CONTAINER, LINK and PHYSICAL (DSS upload) on a collection, an object or both, read back → `captures/b6/` |
| `src/collectionCompare.ts` | Open point A: collection through the ELN aggregation service vs V3 `createExperiments`, compared and deleted → `captures*/collection/` |
| `src/transactionTest.ts` | Open point B: V3 transaction API (7.1, key via `OPENBIS_TX_KEY`, masked) and read+write in one `executeOperations` → `captures*/transaction/` |
| `src/apiTiming.ts` | Time per API call for open, save, create, delete, search and history; server and transfer separated from the network baseline → `captures*/timing/api.json` |
| `src/elnTiming.ts` | ELN in headless Chromium: wall time per action split into API requests, other requests and time without a request, plus CPU time → `captures*/timing/eln.json` |
| `captures/timing/environment.json` | VM facts, calls timed directly on the VM (without the tunnel) and writes after a pause |
| `src/inventoryDiff.ts` | API diff 20.10 vs 7.1 from the two facade source maps → `inventory-2010-diff.md`, `inventory-2010.json` |
| `src/compat2010.ts` | Same probes on both versions (version detection, values, write forms, multiValue/pattern/unique, `$NAME`, move, errors) → `captures/compat/` |
| `src/compareCaptures.ts` | Diff of all captures both versions wrote → `analysis/compare-2010-captures.md` |
| `analysis/compatibility-2010.md` | 20.10 vs 7.1: feature table and consequences for model, adapter and UI |
| `api/v3-2010/` | JS facades served by the 20.10.13.1 instance |
| `captures-2010/` | Captures of the 20.10.13.1 instance (`OPENBIS_TARGET=20.10`) |
| `captures/` | Request/response pairs, one JSON file per call (`setup/`, `seed/`, `read/`) |
| `FINDINGS.md` | Day 1 results |

## Run

Needs an SSH/IAP tunnel to the test VM (AS on `localhost:8080`) and a `.env` (gitignored):

```
OPENBIS_URL=http://localhost:8080
OPENBIS_USER=admin
OPENBIS_PASS=...
OPENBIS_2010_URL=http://localhost:18080
OPENBIS_2010_USER=admin
OPENBIS_2010_PASS=...
```

`OPENBIS_TARGET=20.10` (process environment) switches every script to the 20.10 stack (`~/openbis-2010` on the VM, AS on 18080, DSS on 18081) and writes to `captures-2010/`; the default `7.1` writes to `captures/`. The DSS is reached on `localhost:8081` (7.1) or `localhost:18081` (20.10), so forward those ports too:

```bash
gcloud compute ssh openbis-test --tunnel-through-iap --ssh-key-file=~/.ssh/id_gcp_openbis_vm -- -N -L 8443:127.0.0.1:443 -L 8080:127.0.0.1:8080 -L 8081:127.0.0.1:8081 -L 18080:127.0.0.1:18080 -L 18081:127.0.0.1:18081
```

Scripts that write into `analysis/` (`field-table`, `property-report`, `error-catalog`) read only `captures/`; do not run them with `OPENBIS_TARGET=20.10`.

Fill the password without printing it:

```bash
gcloud compute ssh openbis-test --tunnel-through-iap --ssh-key-file=~/.ssh/id_gcp_openbis_vm --command 'grep ^OPENBIS_ADMIN_PASS= ~/openbis/.env' | sed 's/^OPENBIS_ADMIN_PASS=/OPENBIS_PASS=/'
```

```bash
npm install
npm run version-info
npm run inventory
npm run seed
npm run read-entities
npm run move-test
npm run field-table
npm run property-matrix
npm run codec-check
npm run eln-capture
npm run property-report
npm run write-conflicts
npm run session-rights
npm run eln-token-check
npm run server-identity
npm run error-catalog
npm run search-criteria
npm run bulk-cost
npm run eln-create
npm run eln-settings
npm run afs-files
npm run dataset-ownership
npm run collection-compare
OPENBIS_TX_KEY=… npm run transaction-test   # key from the AS service.properties, never in .env or captures
npm run api-timing -- --keep   # then eln-timing, then api-timing -- --clean
npm run eln-timing
npm run inventory-diff
npm run compat
npm run compare-captures
OPENBIS_TARGET=20.10 npm run seed -- run1   # and the other capture scripts, then compare-captures
npm test
```

## Captures

Every file is `{ endpoint, httpStatus, durationMs, request, response }`. The session token, the
password and `*key*` / `*password*` / `*secret*` server properties are replaced by placeholders
(`<SESSION_TOKEN>`, `<PASSWORD>`, `<MASKED>`); personal access token hashes become `<PAT>`. Failed calls are captured too: they are findings.
