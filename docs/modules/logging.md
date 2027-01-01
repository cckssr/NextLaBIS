---
title: Errors and logging
description: What the user sees when a page fails, and what the log of the server says about it.
sidebar:
  order: 10
covers:
  - nextapp/src/lib/logging
---

Code: `nextapp/src/lib/logging/`, `nextapp/src/lib/auth/answerWith.ts`, `nextapp/src/components/shared/ErrorCode/`, `nextapp/src/instrumentation.ts`, `nextapp/src/components/shell/PageError.client.tsx`

## Error pages

Next.js shows the nearest `error.tsx` above the place that failed. All of them show `PageError`.

| File in `nextapp/src/app/` | Shown when | What stays usable |
| --- | --- | --- |
| `(app)/error.tsx` | A page fails | Header, tabs, and navigation |
| `error.tsx` | The login page or the app shell fails, e.g. because openBIS does not answer who is signed in | Nothing else |
| `global-error.tsx` | The root layout fails | Nothing else |

- **An error of the server has an error code**, the `digest` of Next.js. In production the browser gets nothing else, because texts of openBIS can contain internal details ([decision 17](../decisions/0017-classify-server-errors.md)). The same error has the same code each time.
- **An error in the browser has no code.** The message does not blame openBIS then.
- **A missing entity is no error.** It has its own page, see [Routes](routes.md).

## Errors of an action

Saving, creating, the actions of the menu, and comments stay on the page if the server fails. `answerOrStatus` writes the error to the log and sends its code in the header `X-Error-Code`. `ErrorCode` shows the code below the message, in the bar or in the dialog.

- **Each failure has its own code**, unlike on error pages, so it leads to exactly one entry.
- **No code** means that the text already says what openBIS refused, that the session has ended, or that the server did not answer.
- **Lists, the search, and other parts that only load data** do not show a code. Their errors are in the log as well.

## Log of the server

The app writes to stdout and stderr, so journald or the container collects the log. In production each entry is one line of JSON; during development it is plain text.

| Field | Content |
| --- | --- |
| `time` | UTC |
| `level` | `info` on stdout; `warn` (the user still got what they asked for) and `error` on stderr |
| `message` | Kind of event, always the same text |
| `details` | What tells the event from others, e.g. `method`, `path`, and `route` of a request |
| `error` | `name`, `message`, `category` of an openBIS error, `code` of a network error, `digest` (the error code of the user), `stack`, and `cause` with the same fields |

`instrumentation.ts` writes the entries that need no code elsewhere: the start of the server, with openBIS or with mock data, invalid addresses in the environment, and every error that no code handled. API routes handle theirs in `answerOrStatus`.

To find the error behind an error code, of a page or of an action:

```bash
journalctl -u <service> -o cat | grep '"digest":"623205056"'
```

Next.js also prints each of these errors itself, in several lines that start with `⨯`. This cannot be switched off. One request can also write two entries, because the title and the content of a page load data separately.

## Writing to the log

`logger` is for errors that code handles itself, such as in an API route that answers with a status:

```ts
logger.error("Login failed", error);
```

- **Only on the server.** In the browser it would write to the console of the user.
- **No secrets and no research data**: no passwords, session tokens, cookies, or property values. Paths are logged without their query, and of an error only the fields above.
- **openBIS texts can repeat what the user entered**, so the log needs the same protection as other data of the server.
- **Do not log an error and throw it again**; it would be in the log twice.
