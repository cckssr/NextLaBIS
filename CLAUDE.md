# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

All application code lives inside `nextapp/`. Run every `npm` command from that directory.

```
NextLaBIS/
├── nextapp/          # Next.js app — work here
│   └── src/
│       ├── app/      # Routes (App Router)
│       ├── components/
│       ├── lib/      # Data fetching, mock providers, models
│       └── types/
├── docs/             # Architecture & coding-standards docs
└── .github/          # CI, copilot-instructions.md, issue templates
```

## Commands

```bash
cd nextapp

npm run dev          # Dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm run check-naming # Enforce file naming conventions (also runs in CI)
npm run typecheck    # Type-check app and stories (tsconfig.json + tsconfig.storybook.json)

npm run storybook        # Storybook dev server on :6006
npm run build-storybook  # Static Storybook build
npm run test-storybook   # Render every story in headless Chromium (Vitest + Playwright)
```

The only automated tests are the Storybook story tests (first run needs `npx playwright install chromium-headless-shell`, or set `PLAYWRIGHT_BROWSER_CHANNEL=chrome` to use the installed Google Chrome). CI runs `check-naming → lint → typecheck → build` plus a separate Storybook job (`test-storybook → build-storybook`) on PRs targeting `main` or `develop`.

## Architecture

### Server-first rendering

Pages and layouts are **Server Components by default** — never add `"use client"` to them. Data is fetched on the server and passed as props to Client Components. Client Components handle only interactivity (state, event handlers, browser APIs).

```
app/page.tsx (Server)
  └─ get<Entity>Overview() ← lib/<domain>/get<Entity>Overview.ts (async, server-only)
       └─ mockProvider   ← lib/<domain>/mockProvider.ts (Phase 1)
  └─ <ClientComponent data={...} />   ← "use client"
```

### Phases (= GitHub milestones)

| Phase | Milestone | Label | Scope |
|---|---|---|---|
| **1 (current)** | Phase 1 (Visual-First) | `phase:1-visual-first` | UI components, mock data, Storybook stories |
| 2 | Phase 2 (API Integration) | `phase:2-api` | openBIS JSON-RPC API, auth, real data |
| 3 | Phase 3 (Advanced Features) | `phase:3-advanced` | Advanced ELN / LIMS features |

### Phase 1 constraint

**No real openBIS API calls.** All data comes from `src/lib/mocks/` or `src/lib/<domain>/mockProvider.ts`. The `src/lib/openbis/` directory is reserved but intentionally empty — do not create files there yet. No `/app/api/*` routes, no authentication.

The data-fetching functions `src/lib/<domain>/get<Entity>Overview.ts` (e.g. `lib/spaces/getSpaceOverview.ts`) are the single swap point for Phase 2 API integration; components must not change.

### UI: Mantine only

Use `@mantine/core` (v9), `@mantine/hooks`, `@mantine/form`, `@mantine/dates`, `@mantine/notifications`, and `@tabler/icons-react`. Tables use the in-repo `components/shared/SortableTable` / `AdvancedTable`. Do not introduce Tailwind, shadcn, Radix, or custom CSS frameworks. The custom Mantine theme is in `src/app/styles/theme.ts`.

### Routing

Dynamic entity routes follow the pattern `src/app/(entities)/<entityType>/[permId]/page.tsx`. Page `params` are a `Promise` in Next.js 16:

```tsx
export interface PageProps { params: Promise<{ permId: string }> }
export default async function Page({ params }: PageProps) {
  const { permId } = await params;
  ...
}
```

### Storybook

Every presentational component gets a co-located `<Component>.stories.tsx` (CSF3, `satisfies Meta<typeof X>`). Import types from `@storybook/nextjs-vite`, never `@storybook/react`. Set `title` to `<Folder>/<Component>` (e.g. `Dashboard/SpaceCard`, `Shared/RightsPill`), put shared defaults in `meta.args`, and add one story per meaningful state (roles, empty, long text, overflow). The global decorator in `.storybook/preview.ts` already wraps stories in `MantineProvider` with the app theme and a light/dark toolbar toggle. Only synchronous components can be stories; keep async data loading in pages and `get<Entity>Overview` functions.

## Naming conventions (enforced by CI)

| Artifact | Convention | Example |
|---|---|---|
| React components | `PascalCase.tsx` | `ProjectsTable.client.tsx` |
| Server Components | `.server.tsx` suffix | `Header.server.tsx` |
| Client Components | `.client.tsx` suffix | `AppShellContent.client.tsx` |
| Utilities / hooks | `camelCase.ts` | `datetimeFunctions.ts` |
| Types | `PascalCase.ts` | `OpenBISModel.ts` |

`npm run check-naming` will fail the CI if these rules are violated.

## TypeScript

Strict mode is on (`strict: true`, `noUnusedLocals`, `noUnusedParameters`). Fix type errors; do not suppress with `any` — use `unknown` or generics instead. Path alias `@/*` maps to `src/*`.

## Git workflow

- All PRs target `develop`, not `main`
- Feature branches: `feature/<domain>-<short-name>`
- `main` receives only stable releases (end of a phase)
- Commits on `develop` are squash-merged from PRs
