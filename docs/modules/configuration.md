---
title: Configuration
description: Environment variables that adapt the app to a server.
sidebar:
  order: 9
covers:
  - nextapp/src/lib/config
---

Code: `nextapp/src/lib/config/`, `nextapp/.env.example`

Everything that differs between two installations is an environment variable, never a value in the code. All variables except `OPENBIS_URL` are optional; a blank one counts as missing.

| Variable | Used for | Default |
| --- | --- | --- |
| `APP_TITLE` | Name in the header and in the browser tab (`Page \| Name`) | `NextLaBIS` |
| `APP_DESCRIPTION` | Description of the site in its metadata | `A modern ELN/LIMS interface for openBIS` |
| `OPENBIS_URL` | Address of the openBIS server, without a path. It switches on the login and switches off mock data ([Authentication](auth.md)) | none: mock data with `npm run dev`; a production build does not start |
| `CONTACT_EMAIL` | Address for problems with the login, on the login page | none |
| `LOGIN_MESSAGE` | Plain text above the login form, e.g. which account to use | a standard text |

`OPENBIS_TEST_USER`, `OPENBIS_TEST_PASSWORD`, `OPENBIS_TEST_MAX_OBJECTS`, `OPENBIS_TEST_WRITE`, `OPENBIS_TEST_FREEZE`, `OPENBIS_TEST_OTHER_USER`, and `OPENBIS_TEST_OTHER_PASSWORD` are only for the [tests against a real server](openbis.md#tests-against-a-real-server); the app does not read them.

For development they are in the file `.env.local` in `nextapp/`, which Git ignores. `nextapp/.env.example` is the template and lists all of them.

## Rules

- **Variables are read at runtime.** `getAppConfig` waits for a request, so one build works for several servers, and a change needs only a restart. Without this, Next.js would keep the values of the build.
- **Only the server reads them.** Layouts and pages call `getAppConfig` and pass the values on as props. No variable starts with `NEXT_PUBLIC_`, because Next.js writes those into the build.
- **Title, description, contact, and login message are public.** Everyone who can open the login page can read them.
- **`OPENBIS_URL` should be the address that users open.** Links to objects that they copy from the ELN contain it, and are only recognized if it is the same ([Links to objects](shared-components.md#links-to-objects)). The pages contain its host name.
- **`OPENBIS_URL` has its own function,** `getOpenbisServer` in `lib/openbis/`, because `proxy.ts` needs it before a page is rendered.

## Checks at the start

`checkSettings` checks the settings when the server starts. A server with a wrong one writes the reason to the log and ends with exit code 1, because the mistake would otherwise only show up as a failed login:

- `OPENBIS_URL` is missing in a production build.
- `OPENBIS_URL` does not start with `https://` or `http://`, or has a path.

## Health and version

Both routes need no login:

| Route | Answer |
| --- | --- |
| `/api/health` | 200 while the server runs, with the version of NextLaBIS |
| `/api/health/openbis` | 200 if openBIS answers and its version is supported, otherwise 503; the log has the reason |

Whatever restarts NextLaBIS automatically must use the first one. A restart signs out all users, and does not help if openBIS is down. The version comes from `nextapp/package.json` and is also in the menu of the user and in the log.

## Adding a variable

1. Add it to `AppConfig` and `parseAppConfig`, with a default.
2. Add it to `nextapp/.env.example` and to the table above.
