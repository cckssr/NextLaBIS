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
├── docs/             # Architecture, modules, workflows, decisions (Markdown)
├── packaging/        # Container image, archive, and examples of a release
├── docs-site/        # Builds docs/ into the published site (Astro Starlight)
└── .github/          # CI workflows, issue and PR templates
```

## Commands

```bash
cd nextapp

npm run dev          # Dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm run check-naming # Enforce file naming conventions (also runs in CI)
npm run check-stories # Every component has a story (also runs in CI)
npm run typecheck    # Type-check app and stories (tsconfig.json + tsconfig.storybook.json)

npm run storybook        # Storybook dev server on :6006
npm run build-storybook  # Static Storybook build
npm run test-unit        # Unit tests of pure functions in src/lib (Vitest, no browser)
npm run test-openbis     # API adapter against a real openBIS server (docs/modules/openbis.md); CI starts its own
npm run seed-openbis     # Create the mock data on an openBIS test server (docs/modules/openbis.md)
npm run test-storybook   # Render every story in headless Chromium (Vitest + Playwright)
npx storybook tools test run [--changed]  # Same tests plus an accessibility report (Storybook CLI)
```

Automated tests are the Storybook story tests and unit tests for pure functions in `src/lib/` (`<name>.test.ts` next to the code). Components are tested through their stories. The story tests need a browser (first run needs `npx playwright install chromium-headless-shell`; if that install is not possible, `PLAYWRIGHT_BROWSER_CHANNEL=chrome npm run test-storybook` uses the installed Google Chrome, but `npx storybook tools test run` always needs the Playwright browser). CI runs `check-naming → check-stories → lint → typecheck → test-unit → build` plus a separate Storybook job (`test-storybook → build-storybook`) on every PR that changes `nextapp/`, and an openBIS job per version (`seed-openbis → test-openbis`) when the API adapter changes. PRs into `main`, pushes to `main`, and a nightly run on `develop` run everything (`docs/workflows/ci.md`).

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

| Phase           | Milestone                   | Label                  | Scope                                       |
| --------------- | --------------------------- | ---------------------- | ------------------------------------------- |
| **1 (current)** | Phase 1 (Visual-First)      | `phase:1-visual-first` | UI components, mock data, Storybook stories |
| 2               | Phase 2 (API Integration)   | `phase:2-api`          | openBIS JSON-RPC API, auth, real data       |
| 3               | Phase 3 (Advanced Features) | `phase:3-advanced`     | Advanced ELN / LIMS features                |

### Phase 1 constraint

**Pages show mock data** with `npm run dev`; a production build contains none and does not start without `OPENBIS_URL`. It comes from `src/lib/mocks/` or `src/lib/<domain>/mockProvider.ts`. The API adapter in `src/lib/openbis/` is built alongside (`docs/modules/openbis.md`); only domain functions may use it, and a page is connected to it only when its issue says so. `docs/status.md` says what is connected. With `OPENBIS_URL` set, the app needs a login and must never show mock data (`docs/modules/auth.md`).

The data-fetching functions `src/lib/<domain>/get<Entity>Overview.ts` (e.g. `lib/spaces/getSpaceOverview.ts`) are the single swap point for Phase 2 API integration; components must not change.

### UI: Mantine only

Use `@mantine/core` (v9), `@mantine/hooks`, `@mantine/form`, `@mantine/dates`, `@mantine/dropzone`, `@mantine/notifications`, and `@tabler/icons-react`. Tables use the in-repo `components/shared/SortableTable`. Do not introduce Tailwind, shadcn, Radix, or custom CSS frameworks. The custom Mantine theme is in `src/app/styles/theme.ts`.

### Routing

Dynamic entity routes follow the pattern `src/app/(app)/(entities)/<entityType>/[permId]/page.tsx`. Page `params` are a `Promise` in Next.js 16:

```tsx
export interface PageProps { params: Promise<{ permId: string }> }
export default async function Page({ params }: PageProps) {
  const { permId } = await params;
  ...
}
```

### Storybook (required, enforced by CI)

Storybook is the primary place to build and review UI in Phase 1: build the component in Storybook first, then wire it into the page.

- **Every component in `src/components/` needs a co-located `<Name>.stories.tsx`** (e.g. `SpaceCard.server.tsx` → `SpaceCard.stories.tsx`). `npm run check-stories` fails CI otherwise.
- `scripts/stories-baseline.json` lists legacy components without stories. Only ever remove entries (when you add the story); never add new ones.
- When you change a component's props or states, update its stories in the same PR.
- CSF3 with `satisfies Meta<typeof X>`; import types from `@storybook/nextjs-vite`, never `@storybook/react`.
- `title` is `<Area>/<Component>` (e.g. `Dashboard/SpaceCard`), in larger areas `<Area>/<Group>/<Component>` (e.g. `Entities/Page/EntityHeader`; groups in `docs/workflows/storybook.md`); shared defaults go in `meta.args`.
- One story per meaningful state: default, each role/variant, empty, long text, overflow, error. A story that reproduces a bug is named after it and references the issue.
- Story data comes from `src/lib/mocks/` where possible, so Storybook and the app show the same data.
- `.storybook/preview.ts` already wraps stories in the app's `ThemeProvider` (`src/app/styles/theme-provider.client.tsx`) and a light/dark toggle, loads the same global CSS as `app/layout.tsx`, and pins "now" to `2026-03-01T12:00:00Z` with `mockdate`, so relative dates are stable. `Shared/RightsPill` → `CssCheck` fails if the global CSS stops loading.
- Only synchronous components can be stories. Async server components load data and pass it to a synchronous presentational component; the story targets that component.
- In `play` functions, use the `canvas` and `userEvent` the function receives (`async ({ canvas, userEvent }) => …`) instead of `within(canvasElement)`; older stories still use `within`, leave them unless you are editing them anyway.
- Accessibility checks run with `parameters.a11y.test: "todo"`: violations are reported, not failed. Do not change that level to make a test pass.
- Storybook skills (`/component-docs`, `/write-stories`, `/test-stories`, `/ui-review`) live in `.claude/skills/` (copy in `.agents/skills/` for other agents) and are pinned in `skills-lock.json`. Run their `npx storybook …` commands from `nextapp/`. Where the generated "Storybook" section at the end of this file differs from these rules, these rules win; in particular, keep the explicit `title`.

### Definition of Done (Phase 1 feature)

A Phase 1 feature issue is closed when its PR is merged with: the component(s) plus stories covering all states, mock data in `src/lib/mocks/` or `mockProvider.ts`, the page wired via `get<Entity>Overview`, all checks green (`check-naming`, `check-stories`, `lint`, `typecheck`, `test-unit`, `test-storybook`, `build`), and `Closes #<issue>` in the PR body. Use `Closes` only for issues the PR finishes; for issues it only advances, write `Refs #<issue>`. API work for the same feature is tracked as a separate Phase 2 issue.

## Documentation (checked by CI)

- `docs/` explains architecture, modules, workflows and decisions; Storybook documents components. Where information belongs: `docs/workflows/documentation.md`.
- Before working in a module, read its page in `docs/modules/`. When a change makes a page wrong or incomplete, update the page in the same PR.
- Separate structure, status and plan: `docs/status.md` is the only page for the current state, gaps and temporary limitations (each with its issue); concepts and plans go into the epic or issue; every other page describes only what holds independently of progress. A PR that closes a gap removes it from `docs/status.md`.
- A new folder in `src/components/` or `src/lib/` needs a page that lists it under `covers`.
- Record decisions that affect several modules or are expensive to reverse in `docs/decisions/` (format in its `index.md`). Property field decisions go into `PropertySystem.mdx`.
- Run `npm run check-docs` in `docs-site/` after changing docs or moving files.

## Terminology

Use the current openBIS terms everywhere (types, enums, identifiers, file names, mocks, UI text, docs): **Object**, **Collection**, **Dataset**, and the property data type `OBJECT`. Never use the legacy API names `Sample`, `Experiment`, `DataSet` / `SAMPLE`, `EXPERIMENT`, `DATA_SET`; only the Phase 2 API adapter in `src/lib/openbis/` maps them. Every term is defined technically in `docs/glossary.md`; add new terms there.

## Naming conventions (enforced by CI)

| Artifact          | Convention           | Example                      |
| ----------------- | -------------------- | ---------------------------- |
| React components  | `PascalCase.tsx`     | `EntityTable.client.tsx`     |
| Server Components | `.server.tsx` suffix | `DashboardHeader.server.tsx` |
| Client Components | `.client.tsx` suffix | `AppShellContent.client.tsx` |
| Utilities / hooks | `camelCase.ts`       | `datetimeFunctions.ts`       |
| Types             | `PascalCase.ts`      | `OpenBISModel.ts`            |

`npm run check-naming` will fail the CI if these rules are violated.

## Comments

In the JSX of a component with several parts, a short comment above each part says what it shows or why it is there, e.g. `{/* List of the changed fields. */}` in `EntityEditBar.client.tsx`.

## TypeScript

Strict mode is on (`strict: true`, `noUnusedLocals`, `noUnusedParameters`). Fix type errors; do not suppress with `any` — use `unknown` or generics instead. Path alias `@/*` maps to `src/*`.

## Git workflow

- All PRs target `develop`, not `main`
- Feature branches: `feature/<domain>-<short-name>`
- `main` receives only releases, made as soon as a usable part is finished (`docs/workflows/git-and-releases.md`). PR titles decide the version and the changelog; mark changes that operators must act on with `!`, and use the scope `branding` for the branding folder
- PRs into `develop` are squash-merged by default. The squash commit takes the PR title and the PR description, so keep the description short (Summary, Changes, `Closes`/`Refs`); the DoD checks are enforced by CI, not listed in the PR
- Use a merge commit instead when the separate commits matter (e.g. a move-only commit next to follow-up fixes) or for stacked PRs, where squashing breaks the PRs built on top

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. To test stories in the CLI run:
   ```sh
   npx storybook tools test run [files...]   # every story, or these story files
   npx storybook tools test run --changed    # the stories your changes affect
   ```
4. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

<!-- END:storybook-skills -->
