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
- **Key Architecture**: Server-first data flow + schema-driven property renderers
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
| `src/components/masterdata/` | Property-type renderers       | Schema-driven. One component per openBIS property kind. No openBIS imports. | `boolean.tsx`, `varchar.tsx`, `integer.tsx`, `real.tsx` |
| `src/components/shared/`     | Reusable UI primitives        | Used across multiple features (dashboard, object views, etc.).              | `RightsPill/`, `TagPill/`                               |
| `src/components/shell/`      | App shell & navigation        | Client Components (`.client.tsx`). Layout wrapper, sidebar, topnav.         | `AppShellContent.client.tsx`, `TopNav.client.tsx`       |
| `src/lib/model/`             | Domain models & types         | Entity definitions, type schemas. No openBIS API yet.                       | `OpenBISModel.ts`                                       |
| `src/types/`                 | Shared TypeScript types       | Global type definitions (roles, enums, interfaces).                         | `openbis.ts`                                            |
| `src/lib/`                   | Utilities & future API client | Reserved for: openBIS client (Phase 2+), shared hooks, utilities.           | (Phase 2+)                                              |

---

## File & Naming Conventions

Enforced by `scripts/check-naming.js`:

| File Type         | Convention                   | Pattern                            | Examples                               |
| ----------------- | ---------------------------- | ---------------------------------- | -------------------------------------- |
| Components        | `PascalCase.tsx`             | `^[A-Z][a-zA-Z0-9]*\.tsx?$`        | `BooleanForm.tsx`, `Header.server.tsx` |
| Server Components | `.server.tsx` suffix         | Clarity in `components/dashboard/` | `Header.server.tsx`                    |
| Client Components | `.client.tsx` suffix         | Interactive components             | `AppShellContent.client.tsx`           |
| Utilities         | `snake_case.ts`              | `^[a-z][a-z0-9_]*\.tsx?$`          | `common_functions.ts`                  |
| Type files        | Type definition files        | `openbis.ts`, `OpenBISModel.ts`    | `src/types/openbis.ts`                 |
| Default           | `kebab-case` or `snake_case` | `^[a-z][a-z0-9_-]*\.(tsx?│jsx?)$`  | Other files                            |

**Enforcement**: Run `npm run check-naming` locally before committing. CI will reject violations.

---

## Schema-Driven Pattern

Each openBIS property kind maps to a component in `src/components/masterdata/`:

**Current Implementation** (flat structure):

```shell
masterdata/
  boolean.tsx           → BooleanForm component
  integer.tsx           → IntegerForm component
  varchar.tsx           → VarcharForm component
  real.tsx              → RealForm component
  ... etc
```

**Component Interface** (`FormProps`):

```typescript
interface FormProps {
  code: string; // Property code (unique)
  name: string; // Display name
  description: string; // Long-form description
  pastValue?: string | boolean | number; // Previous value (for forms)
  editable?: boolean; // Readonly if false
  mandatory?: boolean; // Shows asterisk if true
  error?: string; // Validation error message
}
```

**Example** (`src/components/masterdata/boolean.tsx`):

```tsx
"use client";
import { Checkbox, GridCol } from "@mantine/core";
import { useState } from "react";

interface FormProps {
  code: string;
  name: string;
  description: string;
  pastValue?: boolean;
  editable?: boolean;
  mandatory?: boolean;
  error?: string;
}

export function BooleanForm({
  code,
  name,
  description,
  pastValue = false,
  editable = true,
  mandatory = false,
  error = null,
}: FormProps) {
  const [checked, setChecked] = useState(pastValue);
  const gridSpan = { base: 12, sm: 6, lg: "content" };

  return (
    <GridCol span={gridSpan}>
      <Checkbox
        label={name}
        checked={checked}
        onChange={(e) => setChecked(e.currentTarget.checked)}
        disabled={!editable}
        withAsterisk={mandatory}
        description={description}
        error={error}
      />
    </GridCol>
  );
}
```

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

2. **Masterdata Components** (`src/components/masterdata/`) are schema-driven
   - Input: `FormProps` interface (consistent across all property types)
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

One `.stories.tsx` file per component (or per folder):

```tsx
// src/components/masterdata/boolean.stories.tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BooleanForm } from "./boolean";

const meta: Meta<typeof BooleanForm> = {
  component: BooleanForm,
  title: "Masterdata/Boolean",
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    code: "BOOL_PROP",
    name: "Is Active",
    description: "Whether this object is active",
    editable: true,
    mandatory: false,
  },
};

export const Mandatory: Story = {
  args: { ...Default.args, mandatory: true },
};

export const Readonly: Story = {
  args: { ...Default.args, editable: false, pastValue: true },
};

export const WithError: Story = {
  args: { ...Default.args, error: "This field is required" },
};
```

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
  - `feature/property-renderers` → all masterdata components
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
- **Schema-driven** property renderers
- **Strict naming** enforced by CI
- **Visual-first** with mock data (reusable components)
- **Clear Phase 1 → Phase 2** integration path
- **Storybook** for documentation & regression testing
- **Components are contracts** (define prop interfaces early)
