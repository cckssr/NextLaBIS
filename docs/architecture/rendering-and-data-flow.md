---
title: Rendering and data flow
description: How a page gets its data, where the server/client boundary lies, and how the data source is exchanged.
sidebar:
  order: 2
---

## One request, step by step

The space page (`nextapp/src/app/(app)/(entities)/space/[spaceCode]/page.tsx`) is the reference for every entity page:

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
  D-->>P: SpaceOverview or null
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

A domain function (`get<Entity>Overview`) is async and hides the data source. Replacing a mock provider with the API adapter changes only its body; its signature, the page and the components stay the same.

This only works if components never import mocks or providers themselves. Fixtures in `nextapp/src/lib/mocks/` are for providers and stories.

A domain function returns `null` for an unknown entity, and the page then calls `notFound()`.

## Access to openBIS

- openBIS is called on the server only, never from the browser.
- Client Components that need to write or search call the app's own `/app/api/*` routes ([decision 21](../decisions/0021-browser-requests-use-api-routes.md)).
- openBIS DTOs stop at the adapter in `src/lib/openbis/`. It returns the NextLaBIS model and translates the legacy names ([decision 4](../decisions/0004-use-current-openbis-terms.md)).
