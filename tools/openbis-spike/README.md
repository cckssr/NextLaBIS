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
| `src/elnSession.ts`, `src/elnCapture.ts` | AP4: ELN in headless Chromium with an API session cookie; records the save requests → `captures/eln/` |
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
| `captures/` | Request/response pairs, one JSON file per call (`setup/`, `seed/`, `read/`) |
| `FINDINGS.md` | Day 1 results |

## Run

Needs an SSH/IAP tunnel to the test VM (AS on `localhost:8080`) and a `.env` (gitignored):

```
OPENBIS_URL=http://localhost:8080
OPENBIS_USER=admin
OPENBIS_PASS=...
```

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
npm test
```

## Captures

Every file is `{ endpoint, httpStatus, durationMs, request, response }`. The session token, the
password and `*key*` / `*password*` / `*secret*` server properties are replaced by placeholders
(`<SESSION_TOKEN>`, `<PASSWORD>`, `<MASKED>`); personal access token hashes become `<PAT>`. Failed calls are captured too: they are findings.
