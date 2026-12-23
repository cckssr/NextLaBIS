# Sessions, tokens, rights

AP6 of the API spike, against openBIS 7.1.0 (file authentication). Scripts: `npm run session-rights` (`src/sessionRights.ts`, captures `captures/session/`), `npm run eln-token-check` (`src/elnTokenCheck.ts`, `captures/eln/token-check*`), `npm run server-identity` (`captures/session/server-identity.json`). Session tokens and PAT hashes are masked in every capture (`<SESSION_TOKEN>`, `<PAT>`).

## Session

| Call | Behaviour | Capture |
| --- | --- | --- |
| `login(user, password)` | returns the token `<user>-<yyMMddHHmmssSSS>x<32 hex>`; wrong password or unknown user: **result `null`, no error** | `01-…`, `12-…`, `13-…` |
| `getSessionInformation(token)` | no fetch options parameter (passing one: "method parameters invalid"); fields: `sessionToken`, `userName`, `homeGroupCode` (home space, `null` for admin), `personalAccessTokenSession`, `personalAccessTokenSessionName`, `person` (with `space` = home space), `creatorPerson` | `02-getSessionInformation-admin.json` |
| `isSessionActive(token)` | `true`; after logout or for an invalid/unknown token `false`, never an error | `03-…`, `06-…`, `10-…` |
| `logout(token)` | twice: no error | `08-logout-twice.json` |
| Any call with an invalid, logged-out or garbage token | `InvalidSessionException`: "Session token '<token>' is invalid: user is not logged in." (the token is echoed in the message: never log error messages unmasked) | `07-…`, `09-…`, `11-…` |

Configuration (`service.properties` on the instance, read via SSH, not waited for):

- `session-timeout = 720` (minutes of inactivity, i.e. 12 h).
- `max-number-of-sessions-per-user` is not set: default **5 sessions per user**. Every `login` creates a new session, so NextLaBIS must reuse one session per user instead of logging in per request.
- `api.v3.transaction.enabled = true`, transaction timeout default 3600 s.

## Personal access tokens (PATs)

Server limits (`getServerInformation`): `personal-access-tokens-enabled = true`, `personal-access-tokens-max-validity-period = 2592000` (30 days), `personal-access-tokens-validity-warning-period = 432000` (5 days). PATs are stored in a JSON file inside the container (`personal-access-tokens-file-path`), not in the database.

| Case | Result |
| --- | --- |
| `createPersonalAccessTokens` (admin, own, 1 h) | returns a PAT permId; the hash (`$pat-<user>-<timestamp>x<hex>`) only via `getPersonalAccessTokens` |
| Validity 40 days | accepted, **silently cut to 30 days** |
| admin creates a PAT for spike_user (`ownerId`) | allowed |
| spike_user creates a PAT for admin | "User 'spike_user' is not allowed to create a personal access token for user 'admin'" |
| `searchPersonalAccessTokens` as spike_user | sees only own PATs (2) |
| PAT hash instead of session token | works for `getSamples`, `searchSamples`, `updateSamples`; `modifier` is the PAT owner (admin) |
| `getSessionInformation` with PAT | `personalAccessTokenSession: true`, `personalAccessTokenSessionName: "spike-pat"`, `sessionToken: null` |
| `logout` with PAT | no error, but the PAT **keeps working** (`isSessionActive` true) |
| `deletePersonalAccessTokens` | PAT gone; using it: same `InvalidSessionException` as an invalid session token |

## Rights

`spike_user` = USER on SPIKE_A, `spike_observer` = OBSERVER on SPIKE_A, `admin` = INSTANCE_ADMIN. Full matrix: `captures/session/_rights.json`.

| Action | admin | spike_user | spike_observer |
| --- | --- | --- | --- |
| `searchSpaces` (SPIKE_*) | SPIKE_A, SPIKE_B | SPIKE_A | SPIKE_A |
| `searchSamples` total | 20 | 13 | 13 |
| `getSamples` object in SPIKE_A | found | found | found |
| `getSamples` object in SPIKE_B | found | **absent** (no error, empty map) | absent |
| update object in SPIKE_A | ok | ok | denied |
| update object in SPIKE_B | ok | denied | denied |
| create object in SPIKE_A | ok | ok | denied |
| create object in SPIKE_B | ok | denied | denied |
| delete own object in SPIKE_A | ok | **denied** (needs SPACE_POWER_USER) | – |
| `getRights` object / collection / project in SPIKE_A | UPDATE+DELETE | UPDATE | – (empty) |
| `getRights` SPIKE_B ids | UPDATE+DELETE | – | – |
| `getRights` space ids | missing from the result | missing | missing |

Notes:

- Objects without read access are simply absent from `get` results; `update` on them fails with "Access denied to object with SampleIdentifier = […]". The UI cannot distinguish "does not exist" from "not visible" on read.
- Authorization errors list the role names the method needs ("None of method roles '[PROJECT_POWER_USER, …]' could be found in roles of user 'spike_user'").
- `getRights` reports only UPDATE and DELETE here; it never reports CREATE, although spike_user can create objects in SPIKE_A. Space ids are left out of the result entirely. For a "create" button the UI needs the role assignments (`getSessionInformation` → `person.roleAssignments` or `searchRoleAssignments`), not `getRights`.
- `getServerInformation` returns `as-service-properties` (the full server configuration, secrets masked by the server with `*****`) only to admins; observers get the other keys.

## Session sharing with the ELN

`captures/eln/token-check.json`, screenshots `captures/eln/token-check-*.png`:

| Cookie `openbis` set to | ELN result |
| --- | --- |
| session token from an API `login` | logged in; the ELN sends exactly this token in its JSON-RPC calls (also used for the AP4 save capture) |
| PAT hash | **not accepted**: login form |
| invalid token | login form |

API and ELN sessions are the same token type and interchangeable in both directions: the ELN stores its session token in the `openbis` cookie on the openBIS origin, and that token works for the V3 API. A PAT works for the API, not for the ELN.

## Stable server identifier for draft keys

| Candidate | Available via API | Stable? |
| --- | --- | --- |
| instance id (`/etc/openbis/as/instance-id`, a UUID) | **no** | yes, but only on disk |
| `openbis-version`, `api-version` | yes (all users) | changes on upgrade: unusable as key |
| `as-service-properties` (`download-url`, …) | admins only | – |
| data store `DSS1`: `downloadUrl` `https://local.openbis.ch`, `registrationDate` | yes (all users, `searchDataStores`) | changes only on a fresh database |
| person `system` `registrationDate` | yes (all users, `getPersons`) | set when the database is created |
| permIds (`yyyyMMddHHmmssSSS-N`) | yes | unique only within one instance |

Recommendation: draft key = `<normalised openBIS base URL from the NextLaBIS config> + <system person registrationDate> + <userId> + <entity permId>`. The base URL separates servers, the `system` registration date separates a re-installed database on the same URL (old drafts then no longer match permIds that may be reused), and both are readable for every role without an extra service.
