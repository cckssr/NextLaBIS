# Architecture – NextLaBIS

NextLaBIS is a **schema-driven web frontend for openBIS ELN/LIMS**, built with Next.js App Router, React Server Components, and Mantine. This document describes the current architecture, folder structure, and coding patterns.

## Contents

- [Architecture – NextLaBIS](#architecture--nextlabis)
  - [Contents](#contents)
  - [Project Context](#project-context)
  - [Development Approach: Visual-First with Mock Data](#development-approach-visual-first-with-mock-data)
  - [Golden Rules (Non-Negotiable)](#golden-rules-non-negotiable)
    - [Rendering \& Components](#rendering--components)
    - [Data Flow](#data-flow)
    - [openBIS Access (Phase 2+)](#openbis-access-phase-2)
  - [Folder Responsibilities](#folder-responsibilities)
  - [File \& Naming Conventions](#file--naming-conventions)
  - [Schema-Driven Pattern](#schema-driven-pattern)
  - [Styling Rules](#styling-rules)
    - [Mantine Only](#mantine-only)
    - [Responsive Design](#responsive-design)
    - [CSS Modules](#css-modules)
  - [Mock Data Strategy \& API Integration Path](#mock-data-strategy--api-integration-path)
    - [Phase 1: Mock Data Development](#phase-1-mock-data-development)
    - [Phase 2: Real API Integration](#phase-2-real-api-integration)
  - [Component Reusability \& Preservation](#component-reusability--preservation)
  - [Storybook Documentation (Visual-First Workflow)](#storybook-documentation-visual-first-workflow)
    - [Setup](#setup)
    - [Story Convention](#story-convention)
    - [Benefits](#benefits)
  - [What NOT to Do (Phase 1)](#what-not-to-do-phase-1)
  - [Recommended Project Management Structure](#recommended-project-management-structure)
    - [Branch Strategy](#branch-strategy)
    - [Issue/Epic Structure (adapted to visual-first)](#issueepic-structure-adapted-to-visual-first)
    - [Commit Message Strategy](#commit-message-strategy)
  - [Summary](#summary)

---

## Project Context

- **Project**: NextLaBIS – Web UI for openBIS Electronic Lab Notebook / Laboratory Information Management System
- **Current Phase**: **Phase 1 – Visual-First** (dashboard and object views with mock data; visual-first development approach)
- **Stack**: Next.js 16, React 19, TypeScript 6, Mantine 9, @tabler/icons-react, Storybook 11
- **Key Architecture**: Server-first data flow + schema-driven property fields
- **Location**: All code lives in `nextapp/` folder

---

## Development Approach: Visual-First with Mock Data

**Current Strategy** (Phase 1):

- Build dashboard and object views with **mock data first** for direct visual iteration
- Components developed independently of openBIS API integration
- Clear separation: mock data implementation → real API integration path
- All components designed to accept data via props (server-side injection ready)

**Transition Path** (Phase 2):

- Replace mock data with `/app/api/*` endpoints
- Implement openBIS client in `src/lib/openbis/` (does not yet exist)
- Components remain unchanged; only data flow switches from mock → API

---

## Golden Rules (Non-Negotiable)

### Rendering & Components

- Pages and layouts are **Server Components by default**
- **DO NOT** add `"use client"` to pages or layouts
- Client Components allowed **only for user interaction** (state, event handlers)
- Client Components **MUST be small and focused**
- Suffix convention: `.client.tsx` for client components, `.server.tsx` for clarity in dashboard

### Data Flow

- Fetch data on the **server** (currently mock, Phase 2: openBIS API)
- Pass data to Client Components via **props only**
- Do not duplicate openBIS logic in UI code
- Do not use raw openBIS DTOs in components; transform server-side

### openBIS Access (Phase 2+)

- openBIS will be **server-only**
- **NEVER** call openBIS from the browser
- **NEVER** import openBIS clients into Client Components
- Client Components may call only `/app/api/*` endpoints

---

## Folder Responsibilities

| Folder                       | Purpose                       | Rules                                                                       | Examples                                                |
| ---------------------------- | ----------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------- |
| `src/app/`                   | Routes, pages, layouts        | Server Components by default. No business logic.                            | `dashboard/page.tsx`, `layout.tsx`                      |
| `src/app/api/`               | API endpoints (Phase 2+)      | Currently empty. Will interface with openBIS.                               | `/api/spaces/[id]` (future)                             |
| `src/components/dashboard/`  | Dashboard-specific UI         | Server Components with `.server.tsx` suffix. Cards, summaries, overviews.   | `Header.server.tsx`, `SearchCard.server.tsx`            |
| `src/components/properties/` | Property fields               | Schema-driven. One field component per openBIS data type, sharing one contract and shell. No openBIS API imports. | `PropertyFieldShell.tsx` |
| `src/components/objects/`    | Object page UI                | Connects the entity form to `src/lib/objects/`.                             | `ObjectProperties.client.tsx`                           |
| `src/components/shared/`     | Reusable UI primitives        | Used across multiple features (dashboard, object views, etc.).              | `RightsPill/`, `TagPill/`                               |
| `src/components/shell/`      | App shell & navigation        | Client Components (`.client.tsx`). Layout wrapper, sidebar, topnav.         | `AppShellContent.client.tsx`, `TopNav.client.tsx`       |
| `src/lib/model/`             | Domain models & types         | Entity definitions, type schemas. No openBIS API yet.                       | `OpenBISModel.ts`                                       |
| `src/types/`                 | Shared TypeScript types       | Global type definitions (roles, enums, interfaces).                         | `openbis.ts`                                            |
| `src/lib/`                   | Utilities & future API client | Reserved for: openBIS client (Phase 2+), shared hooks, utilities.           | (Phase 2+)                                              |

---

## File & Naming Conventions

Enforced by `scripts/check-naming.js`:

| File type         | Convention                       | Example                                     |
| ----------------- | -------------------------------- | ------------------------------------------- |
| Components        | `PascalCase.tsx`                 | `PropertyFieldShell.tsx`                    |
| Server Components | `.server.tsx` suffix             | `Header.server.tsx`                         |
| Client Components | `.client.tsx` suffix             | `AppShellContent.client.tsx`                |
| Stories           | `<Component>.stories.tsx`        | `PropertyFieldShell.stories.tsx`            |
| Storybook docs    | `PascalCase.mdx` in `components` | `PropertySystem.mdx`                        |
| Utilities / hooks | `camelCase.ts`                   | `datetimeFunctions.ts`                      |
| Types             | `PascalCase.ts` (or `model.ts`)  | `OpenBISModel.ts`, `lib/properties/model.ts` |

**Enforcement**: Run `npm run check-naming` locally before committing. CI will reject violations.

---

## Schema-Driven Pattern

Entity forms are driven by configuration, not hand-written per entity type: an entity type's property assignments decide which fields appear, in which section and order. This splits into three layers:

1. **Domain model** (`src/lib/properties/`): data types, property types, assignments and raw values, independent of React. Each data type has a **codec** (raw openBIS value ⇄ typed value) and a **field-level validator**, both pure functions.
2. **Field components** (`src/components/properties/`): one per data type. All implement the same controlled contract (`PropertyFieldProps<T>`: `value`, `onChange`, `mode`, `readOnly`, `mandatory`, `error`, …) and render inside one shared shell, so every field looks and behaves alike in view, edit, read-only and empty state. Fields only see typed values; they never parse openBIS strings themselves.
3. **Form assembly** (`src/components/properties/form/`): maps each assignment to its field and codec, groups by section, orders by ordinal, lays fields out by their preferred span, and owns form-level validation (mandatory fields).

```
raw properties ──codec.parse──▶ typed value ──▶ <Field value onChange />
update map     ◀──codec.serialize── typed value ◀──┘
```

The data-fetching functions remain the single swap point for Phase 2: they return raw values, so the same codecs work with mock data and with the openBIS API.

The detailed decisions (look of each state, validation scope, layout, accessibility, openBIS specifics) and the story checklist every field must meet live in the Storybook page **Properties/Introduction** (`src/components/properties/PropertySystem.mdx`).

---

## Styling Rules

### Mantine Only

- **REQUIRED**: Use Mantine 9 components and theme tokens
- **FORBIDDEN**: Tailwind, shadcn, Radix, or custom CSS frameworks
- Layout: `Grid`, `GridCol`, `Stack`, `Flex` (responsive by design)
- Icons: `@tabler/icons-react` only
- Theme: defined in `src/app/styles/theme.ts`

### Responsive Design

- Mobile-first: `{ base: 12, sm: 6, lg: "content" }`
- Test on mobile, tablet, desktop
- Verify breakpoints match Mantine defaults

### CSS Modules

Only when Mantine is insufficient:

```tsx
// Component.module.css – scoped to Component.tsx
import styles from "./Component.module.css";
```

---

## Mock Data Strategy & API Integration Path

### Phase 1: Mock Data Development

- All data flows through props (no changes needed for Phase 2)
- Mock data stored alongside page components or in `src/lib/mock/` (future)
- Use realistic data structures that match openBIS entities
- Document mock data assumptions in comments

**Example** (`src/app/dashboard/page.tsx`):

```tsx
const MOCK_SPACES = [
  {
    code: "SPACE_ONE",
    modificationDate: new Date("2025-12-10"),
    // ... more fields
  },
  // ...
];

export default function DashboardPage() {
  return <SpacesOverviewCard spaces={MOCK_SPACES} />;
}
```

### Phase 2: Real API Integration

**No component changes required.** Only data source changes:

```tsx
// src/app/dashboard/page.tsx (Phase 2)
import { fetchSpaces } from "@/lib/openbis/server";

export default async function DashboardPage() {
  const spaces = await fetchSpaces(); // Real API
  return <SpacesOverviewCard spaces={spaces} />;
}
```

---

## Component Reusability & Preservation

Components developed with mock data remain **100% reusable**:

1. **Shared Components** (`src/components/shared/`) are feature-agnostic
   - Directly reuse in dashboard, object views, forms
   - No mock data embedded

2. **Property Fields** (`src/components/properties/`) are schema-driven
   - Input: one contract (`PropertyFieldProps<T>`) shared by all data types
   - Reuse in any form (object creation, editing, filtering)

3. **Dashboard Components** (`src/components/dashboard/`) accept data via props
   - Prop interface is your "contract"
   - Replace mock data source; components stay the same

**Best Practice**: Define prop interfaces early, treat them as contracts. Mock data becomes implementation detail.

---

## Storybook Documentation (Visual-First Workflow)

Storybook amplifies the visual-first approach by documenting component states and variations.

### Setup

Storybook 11 is installed in `nextapp/`; see [storybook-guide.md](storybook-guide.md) for configuration, commands and the agent skills.

### Story Convention

One `<Component>.stories.tsx` file next to each component, with one story per meaningful state (default, each variant, empty, long text, overflow, error) and `play` functions for interaction. The full rules are in `CLAUDE.md` and [storybook-guide.md](storybook-guide.md); `src/components/properties/shared/PropertyFieldShell.stories.tsx` is a complete example.

### Benefits

- Visual regression testing (Percy, Chromatic)
- Live documentation of all component states
- Design hand-off to backend developers
- Easy to review design changes in PRs

---

## What NOT to Do (Phase 1)

- ❌ Import `lib/openbis/*` (doesn't exist yet)
- ❌ Create `/app/api/*` route handlers (Phase 2)
- ❌ Add state management beyond `useState` (Zustand/Context in Phase 2)
- ❌ Call `fetch()` from Client Components to external APIs
- ❌ Use raw openBIS DTOs; transform server-side
- ❌ Introduce new UI libraries (Tailwind, shadcn, Radix)

---

## Recommended Project Management Structure

To reduce git history noise and clarify your visual-first workflow:

### Branch Strategy

- **Feature branches per view/feature**:
  - `feature/dashboard-overview` → mock data + UI
  - `feature/object-view` → mock data + UI
  - `feature/props-<type>` → one property field per branch
- **Work-in-progress commits** (squash before merge):
  - Commit frequently while exploring UI
  - Squash into logical chunks before PR
  - Cleaner history, easier review

### Issue/Epic Structure (adapted to visual-first)

Instead of "Phase 1 → Phase 2":

```shell
Epic: Dashboard View
├── [x] Mock data structure
├── [x] UI scaffolding with mock
├── [ ] API integration point (Phase 2)
└── [ ] Real openBIS data (Phase 2)

Epic: Object View
├── [ ] Mock data structure
├── [ ] UI scaffolding with mock
├── [ ] API integration point (Phase 2)
└── [ ] Real openBIS data (Phase 2)
```

### Commit Message Strategy

```shell
[feature/dashboard] Add spaces overview card with mock data
[feature/dashboard] Fix responsive layout on mobile
[refactor/shared] Extract TagPill to shared components

// When ready for Phase 2:
[phase2/dashboard] Integrate real spaces API
```

This way, your commits reflect both the feature AND the development stage.

---

## Summary

- **Server-first** data flow (mock → API)
- **Schema-driven** property fields
- **Strict naming** enforced by CI
- **Visual-first** with mock data (reusable components)
- **Clear Phase 1 → Phase 2** integration path
- **Storybook** for documentation & regression testing
- **Components are contracts** (define prop interfaces early)
