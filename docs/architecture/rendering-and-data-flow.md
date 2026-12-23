---
title: Rendering and data flow
description: How a page gets its data, where the server/client boundary lies, and what changes in Phase 2.
sidebar:
  order: 2
---

## One request, step by step

The space page (`nextapp/src/app/(entities)/space/[spaceCode]/page.tsx`) is the reference for every entity page:

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as page.tsx (server)
  participant D as getSpaceOverview
  participant M as mockProvider
  participant C as Components
  B->>P: GET /space/SPACE_ONE
  P->>D: getSpaceOverview(code)
  D->>M: find the space
  M-->>D: SpaceOverview or null
  D-->>P: SpaceOverview or error
  P->>C: props
  C-->>B: HTML, JavaScript for client components
```

The page awaits its params and loads everything it needs in parallel:

```tsx
const { spaceCode } = await params; // a Promise since Next.js 15

const [spaceOverview, crumbs] = await Promise.all([
  getSpaceOverview(spaceCode),
  getBreadcrumbs("SPACE", spaceCode),
]);
```

## Server and client

Pages and layouts are Server Components and never get `"use client"`. A component becomes a Client Component only when it needs state, event handlers or browser APIs, and is then kept small. The file name says which one it is: `.server.tsx` or `.client.tsx`. Components without a suffix, such as `PropertyFieldShell.tsx`, work on both sides.

Consequences:

- **The theme is imported by the server layout.** `nextapp/src/app/styles/theme.ts` must therefore use plain objects, not `Select.extend(...)`; Mantine components are only references on the server, and the build fails.
- **Async Server Components cannot be shown in Storybook.** Load the data in the page and pass it to a synchronous component.

## The swap point

A domain function (`get<Entity>Overview`) is async even though the mocks are not, because the API will be. In Phase 2 its body changes from the mock provider to the API adapter. Its signature, the page and the components stay as they are.

This only works if components never import mocks or providers themselves. Fixtures in `nextapp/src/lib/mocks/` are for providers and stories.

## Rules for Phase 2

- openBIS is called on the server only, never from the browser.
- Client Components that need to write or search call the app's own `/app/api/*` routes.
- openBIS DTOs stop at the adapter in `src/lib/openbis/`. It returns the NextLaBIS model and translates the legacy names ([decision 4](../decisions/0004-use-current-openbis-terms.md)).

## Known deviations

- There are no `error.tsx`, `loading.tsx` or `not-found.tsx` files yet. `getSpaceOverview` throws for an unknown space, which ends in the generic error page of Next.js. `getObjectOverview` returns `null`, and the object page answers with a 404 (`notFound()`); new domain functions follow this pattern.
- The dashboard keeps its spaces in a constant inside `nextapp/src/app/(misc)/dashboard/page.tsx` instead of using a domain function.
- `getCollectionOverview` is not used by any page yet, and its mock provider compares the permId it receives with a project code, so it never finds a collection.
