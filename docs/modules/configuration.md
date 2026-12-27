---
title: Configuration
description: Environment variables that adapt the app to a server.
sidebar:
  order: 9
covers:
  - nextapp/src/lib/config
---

Code: `nextapp/src/lib/config/`, `nextapp/.env.example`

Everything that differs between two installations is an environment variable, never a value in the code. All variables are optional; a blank one counts as missing.

| Variable | Used for | Default |
| --- | --- | --- |
| `APP_TITLE` | Name in the header and in the browser tab (`Page \| Name`) | `NextLaBIS` |
| `APP_DESCRIPTION` | Description of the site in its metadata | `A modern ELN/LIMS interface for openBIS` |

For development they are in the file `.env.local` in `nextapp/`, which Git ignores. `nextapp/.env.example` is the template and lists all of them.

## Rules

- **Variables are read at runtime.** `getAppConfig` waits for a request, so one build works for several servers, and a change needs only a restart. Without this, Next.js would keep the values of the build.
- **Only the server reads them.** Layouts and pages call `getAppConfig` and pass the values on as props. No variable starts with `NEXT_PUBLIC_`, because Next.js writes those into the build.
- **Titles and descriptions are public.** Everyone who can open the app can read them.

## Adding a variable

1. Add it to `AppConfig` and `parseAppConfig`, with a default.
2. Add it to `nextapp/.env.example` and to the table above.
