---
title: Authentication
description: Login with an openBIS account, the session of a browser, and pages without real data.
sidebar:
  order: 8
covers:
  - nextapp/src/lib/auth
  - nextapp/src/components/auth
---

Code: `nextapp/src/lib/auth/`, `nextapp/src/components/auth/`, `nextapp/src/proxy.ts`, `nextapp/src/app/api/session/route.ts`

## With or without openBIS

The environment variable `OPENBIS_URL` decides, e.g. `https://openbis.example.org` without a path. It is read when the server starts, for development from the file `.env.local` in `nextapp/`.

- **Without it**, all pages show mock data and there is no login.
- **With it**, every page needs a login, and mock data is never shown. A page that has only mock data shows a notice instead: `MOCK_PAGES` in `nextapp/src/proxy.ts` lists them. As a second barrier, domain functions call `assertMockData` before they return mock data. Remove both for a page when its domain function calls openBIS.

A contact and a message on the login page are optional, see [Configuration](configuration.md).

## Login step by step

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as /api/session
  participant S as SessionStore
  participant O as openBIS
  B->>R: user and password
  R->>O: login
  O-->>R: openBIS token
  R->>S: is the user signed in elsewhere?
  S-->>R: token of that session, or none
  R->>S: add this browser
  R-->>B: cookie with a random id
```

- **The browser only gets a random id**, in a cookie that scripts cannot read. The openBIS token stays on the server ([decision 18](../decisions/0018-reuse-one-server-session-per-user.md)).
- **All browsers of a user share one openBIS session.** The password is checked by openBIS each time; if there is a session already, the new one is ended again. Signing out ends the openBIS session only with the last browser.
- **After the login the page is loaded anew**, so that nothing of another user stays in the router. The page the user wanted is in the parameter `from`; `toReturnPath` accepts only pages of this app.

## Using the session

Domain functions that call openBIS go through `runAsUser` in `getSession.ts`:

```ts
return runAsUser((session) => fetchObjectOverview(session, permId));
```

It shows the login page if there is no session, or if openBIS has ended it. `proxy.ts` only looks whether there is a cookie, to save a detour; it is no check. Do not rely on the layout either: Next.js does not render it again when the user moves to another page.

An API route must not answer with the login page. Its domain function uses `runInSession` instead, which ends with an error of the category `session`. `answerWith` turns the categories of errors into a status, here 401, and the result into JSON:

```ts
return answerWith(() => getNavigationPath(page));
```

The function in the browser that calls the route then opens the login page.

## What can be exchanged

| Part | Now | To exchange it |
| --- | --- | --- |
| Way to sign in | User and password | Everything that gets an openBIS token, such as single sign-on, passes it to `startBrowserSession` |
| Place of the sessions | Memory of the server ([decision 24](../decisions/0024-keep-browser-sessions-in-memory.md)) | Implement `SessionStore` and return it in `getSessionStore` |
