---
title: API adapter
description: The only code that talks to openBIS, and how it is tested with recorded answers.
sidebar:
  order: 7
covers:
  - nextapp/src/lib/openbis
---

Code: `nextapp/src/lib/openbis/`

The adapter calls the V3 API of openBIS and returns the [entity model](data-layer.md#entity-model). Legacy names such as `Sample` and everything that differs between openBIS 7 and 20.10 end here. Only domain functions in `nextapp/src/lib/` use it, and only on the server.

| File | Content |
| --- | --- |
| `rpc.ts` | `callOpenbis` (with a session) and `callPublic` (without one, e.g. for the login); `dto` builds a DTO of a request |
| `getServerCapabilities.ts` | Version of the server, known before login ([decision 13](../decisions/0013-support-openbis-20-10-and-7.md)) |
| `getOpenbisServer.ts` | Address of the server from `OPENBIS_URL` ([Authentication](auth.md)) |
| `session.ts` | Login, logout, and the user of a session |
| `classifyError.ts`, `OpenbisError.ts` | Category of an error ([decision 17](../decisions/0017-classify-server-errors.md)) |
| `dto.ts` | Types of the DTOs, with the fields NextLaBIS reads |
| `dtoReader.ts` | Finds a DTO that openBIS sent only as a number |
| `toModel.ts` | Translates DTOs into the model |
| `fetchOptions.ts` | Parts of requests that several functions share |
| `fetch<Entity>Overview.ts` | One request for everything a page shows |
| `fetch<Entity>Path.ts` | The levels above an entity, for the breadcrumbs |

## Rules of the API

- **A repeated DTO is only a number.** openBIS writes each DTO once per answer and later only its `@id`. Such a field has the type `Ref` in `dto.ts`, so TypeScript demands `reader.read(…)`. Compare a `Ref` with `null`; a check for truth would also exclude the number 0.
- **`null` has two meanings.** A field that was not requested looks like a relation that does not exist. The `fetchOptions` in each DTO tell them apart; `toModel.ts` turns them into `undefined` and `null` ([decision 14](../decisions/0014-link-entities-by-permid.md)).
- **Hidden entities are missing without a hint.** An object the user may not see looks like an unknown one, and it is missing from the parents and children of others. A list of relations can therefore be incomplete, and must never be written back as a whole.
- **Every failure is an `OpenbisError`**, also when openBIS does not answer. A login with a wrong password is no failure for openBIS: it returns `null`.

## Tests with recordings

`nextapp/recordings/` has complete answers of openBIS 7.1.0 and 20.10.13.1 to the requests of the adapter, and the texts of failed calls with the category they should get. They come from test servers with made-up data. The unit tests run the adapter with them, once per version.

| Recording | Special about it |
| --- | --- |
| `object-all.json` | A value for every data type the version has |
| `object-named-1.json` | Name, restricted OBJECT property, child that is also a component, dataset, MATERIAL on 20.10 |
| `object-named-2.json` | Parent and container |
| `object-shared.json` | No space, project, or collection |
| `object-path-named-1.json` | The levels above `object-named-1.json` |

## Tests against a real server

`npm run test-openbis` in `nextapp/` runs the adapter against a real openBIS server and compares it with the raw answers. CI has no such server, so it is run by hand: before a PR that changes the adapter, once with openBIS 7 and once with 20.10, and to check a new server.

It needs three variables, in `nextapp/` in the file `.env.local`, which Git ignores, or in the shell:

```bash
OPENBIS_URL=http://localhost:8080
OPENBIS_TEST_USER=…
OPENBIS_TEST_PASSWORD=…
```

- **It changes no data.** The only write is one that openBIS must refuse, because its object does not exist.
- **Every object the user sees is compared**, up to 300 (`OPENBIS_TEST_MAX_OBJECTS`): identifiers, relations, dates, properties, the assignments of its type, and the levels above it. The codecs must understand every value.
- **The result depends on the data of the server.** The output says how many values of each data type were tested, and which types no object has.
- **Differences are named** with the object, the field, and both values. They can contain real data, so do not copy them into an issue.

The tests are in `nextapp/openbis-tests/`. Every function that is added to the adapter gets a test there, next to its recordings.

## Update a recording

When the fetch options of a request change, record its answers again on both versions. The repository is public: a recording must not contain passwords, session tokens, or real data.
