# Storybook Setup & Best Practices

## Overview

Storybook serves two purposes in NextLaBIS:

1. **Living documentation** – Visual reference for all components & their states
2. **Visual regression testing** – Catch unintended design changes early
3. **Design hand-off** – Developers & designers review components in isolation

## Contents

- [Storybook Setup \& Best Practices](#storybook-setup--best-practices)
  - [Overview](#overview)
  - [Contents](#contents)
  - [Setup (Installed)](#setup-installed)
    - [Commands (run in `nextapp/`)](#commands-run-in-nextapp)
    - [Shared preview](#shared-preview)
    - [Agent skills](#agent-skills)
    - [Limitations](#limitations)
  - [Story Convention](#story-convention)
    - [Basic Story Template](#basic-story-template)
    - [Dashboard Component Story](#dashboard-component-story)
    - [Shared Component Story](#shared-component-story)
  - [Story Organization (Folder Structure in Storybook UI)](#story-organization-folder-structure-in-storybook-ui)
  - [Best Practices](#best-practices)
    - [1. **Cover All States**](#1-cover-all-states)
    - [2. **Reuse Mock Data**](#2-reuse-mock-data)
    - [3. **Document Complex Interactions**](#3-document-complex-interactions)
    - [4. **Use `parameters` for Layout Control**](#4-use-parameters-for-layout-control)
    - [5. **Tag for Filtering**](#5-tag-for-filtering)
    - [6. **Viewport Testing**](#6-viewport-testing)
  - [Integration with Development Workflow](#integration-with-development-workflow)
    - [Phase 1: Stories as You Build](#phase-1-stories-as-you-build)
    - [Phase 2: Stories as Regression Tests](#phase-2-stories-as-regression-tests)
    - [CI Integration (GitHub Actions)](#ci-integration-github-actions)
  - [Storybook vs. Figma](#storybook-vs-figma)
  - [Maintenance](#maintenance)
    - [Keep Stories in Sync with Components](#keep-stories-in-sync-with-components)
    - [Cleanup Unused Stories](#cleanup-unused-stories)
  - [Summary](#summary)

---

## Setup (Installed)

Storybook 11 is installed in `nextapp/` with the `@storybook/nextjs-vite` framework (Vite builder, Next.js shims for `next/link`, `next/image`, routing).

| File                      | Purpose                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`      | Story globs (`src/**/*.stories.tsx`, `src/**/*.mdx`) and addons: docs, a11y, vitest, chromatic      |
| `.storybook/preview.ts`   | `MantineProvider` with the app theme, light/dark toggle, app global CSS, pinned date, a11y settings |
| `.storybook/env.d.ts`     | Vite ambient types (CSS modules, assets) for the Storybook typecheck                                |
| `tsconfig.storybook.json` | Typechecks `.storybook/` and all `*.stories.tsx` (the app `tsconfig.json` excludes stories)         |
| `vitest.config.ts`        | Runs every story as a smoke test in headless Chromium via `@storybook/addon-vitest`                 |

### Commands (run in `nextapp/`)

```bash
npm run storybook        # Dev server on http://localhost:6006
npm run build-storybook  # Static build into storybook-static/
npm run test-storybook   # Render all stories in headless Chromium
npm run typecheck        # App + stories typecheck

npx storybook tools test run            # Story tests plus an accessibility report
npx storybook tools test run --changed  # Only the stories your uncommitted changes affect
```

The first test run needs the Playwright browser: `npx playwright install chromium-headless-shell`. If that install is not possible, `npm run test-storybook` can use the locally installed Google Chrome instead (`npx storybook tools test run` cannot):

```bash
PLAYWRIGHT_BROWSER_CHANNEL=chrome npm run test-storybook
```

`npx storybook tools test run` reuses a running `npm run storybook` dev server. If it reports that the browser executable does not exist although it is installed, restart the dev server.

CI runs `test-storybook` and `build-storybook` in a dedicated job.

### Shared preview

- **Global CSS:** the preview imports the same stylesheets as `src/app/layout.tsx` (`@mantine/core` and `@mantine/dates`). Keep both lists in sync.
- **Pinned date:** every story runs with "now" fixed to `2026-03-01T12:00:00Z` (`mockdate`, set in `beforeEach`), so relative dates such as "modified 1 month ago" are stable. Choose mock dates relative to that.
- **CSS check:** `Shared/RightsPill` → `CssCheck` asserts the computed background color of the admin pill. It is the only story that fails when the global CSS, the theme or CSS modules stop loading; keep exactly one such story.
- **Accessibility:** `parameters.a11y.test` is `"todo"`, so violations are reported (Storybook UI, `npx storybook tools test run`) but do not fail tests. Do not change the level to make a test pass.

### Agent skills

Storybook ships agent skills, installed in `.claude/skills/` (and `.agents/skills/` for other agents) and pinned in `skills-lock.json`. Each skill runs `npx storybook skills <name>` and follows its output; run them from `nextapp/`.

| Skill                | Use                                                                    |
| -------------------- | ---------------------------------------------------------------------- |
| `/component-docs`    | Look up existing components, props and usage before building a new one |
| `/write-stories`     | Rules for writing stories for this Storybook version                   |
| `/test-stories`      | Run story tests with accessibility checks                              |
| `/ui-review`         | Create a Storybook review page of changed or named stories             |
| `/storybook-setup`   | Set up Storybook for a project (already done here)                     |
| `/storybook-upgrade` | Upgrade Storybook; keeps the skills and `skills-lock.json` in step     |

Where the generated rules differ from this project's conventions (for example, they leave `title` out; we set it), `CLAUDE.md` wins.

### Limitations

- Only synchronous components can be rendered. Async Server Components (e.g. `ActivitiesOverviewCard`) need their data passed as props, or a sync presentational child component that gets the story.
- Import `Meta`/`StoryObj` from `@storybook/nextjs-vite` and test helpers from `storybook/test`. ESLint (`storybook/no-renderer-packages`) rejects `@storybook/react`.

---

## Story Convention

Create one `.stories.tsx` file per component (or per folder for shared components).

### Basic Story Template

```typescript
// src/components/masterdata/boolean.stories.tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BooleanForm } from "./boolean";

const meta: Meta<typeof BooleanForm> = {
  component: BooleanForm,
  title: "Masterdata/Boolean",
  tags: ["autodocs"], // Auto-generate docs
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default happy path
export const Default: Story = {
  args: {
    code: "IS_ACTIVE",
    name: "Is Active",
    description: "Whether this object is active in the system",
    editable: true,
    mandatory: false,
  },
};

// Mandatory field (shows asterisk)
export const Mandatory: Story = {
  args: { ...Default.args, mandatory: true },
};

// Readonly (disabled state)
export const Readonly: Story = {
  args: { ...Default.args, editable: false, pastValue: true },
};

// With validation error
export const WithError: Story = {
  args: { ...Default.args, error: "This field is required" },
};

// Long description (tests text wrapping)
export const LongDescription: Story = {
  args: {
    ...Default.args,
    description:
      "This is a very long description that explains the purpose and usage of this boolean field in great detail. It may wrap across multiple lines on smaller screens.",
  },
};
```

### Dashboard Component Story

```typescript
// src/components/dashboard/SpacesOverviewCard.stories.tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SpacesOverviewCard } from "./SpacesOverviewCard.server";
import { spaceOverviewMock as MOCK_SPACES } from "@/lib/mocks/mockSpace";

const meta: Meta<typeof SpacesOverviewCard> = {
  component: SpacesOverviewCard,
  title: "Dashboard/SpacesOverview",
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen", // Full page layout
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    spaces: MOCK_SPACES,
  },
};

export const Empty: Story = {
  args: {
    spaces: [],
  },
};

export const SingleSpace: Story = {
  args: {
    spaces: [MOCK_SPACES[0]],
  },
};

export const ManySpaces: Story = {
  args: {
    spaces: MOCK_SPACES.concat(MOCK_SPACES), // 8 spaces
  },
};

export const ReadOnlyUser: Story = {
  args: {
    spaces: MOCK_SPACES.map((space) => ({
      ...space,
      spaceRights: "user" as const, // Limited permissions
    })),
  },
};
```

### Shared Component Story

```typescript
// src/components/shared/RightsPill/RightsPill.stories.tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RightsPill } from "./RightsPill";

const meta: Meta<typeof RightsPill> = {
  component: RightsPill,
  title: "Shared/RightsPill",
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = {
  args: { role: "admin" },
};

export const PowerUser: Story = {
  args: { role: "power_user" },
};

export const User: Story = {
  args: { role: "user" },
};

export const Observer: Story = {
  args: { role: "observer" },
};
```

---

## Story Organization (Folder Structure in Storybook UI)

Stories are organized by `title` in the `Meta`:

```
Masterdata/
  ├── Boolean
  ├── Integer
  ├── Varchar
  └── Real

Dashboard/
  ├── Header
  ├── SpacesOverview
  └── ActivitiesOverview

Shared/
  ├── RightsPill
  └── TagPill

Shell/
  ├── AppShellContent
  ├── AppShellLayout
  ├── Breadcrumbs
  ├── SideNav
  └── TopNav
```

---

## Best Practices

### 1. **Cover All States**

For every component, create stories for:

- ✅ **Default** (happy path)
- ✅ **Mandatory** (if applicable)
- ✅ **Readonly/Disabled** (if applicable)
- ✅ **With Error** (validation states)
- ✅ **Edge Cases** (empty, long content, many items)

### 2. **Reuse Mock Data**

```typescript
import { spaceOverviewMock as MOCK_SPACES } from "@/lib/mocks/mockSpace";

export const Default: Story = {
  args: { spaces: MOCK_SPACES },
};
```

This keeps mock data DRY and ensures consistency between Storybook and your app.

### 3. **Document Complex Interactions**

Use `play()` function for interactive testing:

```typescript
import { expect, fn } from "storybook/test";

export const InteractiveCheckbox: Story = {
  args: { ...Default.args, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("checkbox"));
    await expect(args.onChange).toHaveBeenCalled();
  },
};
```

Use the `canvas` and `userEvent` the play function receives; don't wrap `canvasElement` in `within()`.

### 4. **Use `parameters` for Layout Control**

```typescript
export const FullPage: Story = {
  parameters: {
    layout: 'fullscreen', // No padding
  },
  args: { ... },
};

export const Centered: Story = {
  parameters: {
    layout: 'centered', // Centered in viewport
  },
  args: { ... },
};
```

### 5. **Tag for Filtering**

```typescript
const meta: Meta<typeof Component> = {
  component: Component,
  title: "Category/Component",
  tags: ["autodocs"], // Auto-generate docs page
};
```

### 6. **Viewport Testing**

```typescript
export const MobileView: Story = {
  args: { ... },
  globals: { viewport: { value: 'mobile1' } },
};

export const TabletView: Story = {
  args: { ... },
  globals: { viewport: { value: 'tablet' } },
};
```

---

## Integration with Development Workflow

### Phase 1: Stories as You Build

```bash
# Start Storybook alongside dev server
npm run storybook
# Open another terminal
npm run dev
```

- Build component → add story
- Test in browser → verify in Storybook
- Iterate design → update story

### Phase 2: Stories as Regression Tests

Use tools like **Chromatic** (cloud visual testing):

```bash
npm install --save-dev chromatic
npx chromatic --project-token=YOUR_TOKEN
```

This catches unintended design changes in PRs.

### CI Integration (GitHub Actions)

```yaml
# .github/workflows/storybook.yml
name: Storybook Build
on: [pull_request, push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npm ci
      - run: npm run build-storybook
      - uses: chromaui/action@v1
        with:
          projectToken: ${{ secrets.CHROMATIC_PROJECT_TOKEN }}
```

---

## Storybook vs. Figma

| Aspect              | Storybook                              | Figma                    |
| ------------------- | -------------------------------------- | ------------------------ |
| **Purpose**         | Component library + regression testing | Visual design mockups    |
| **Audience**        | Developers                             | Designers & stakeholders |
| **Data**            | Real mock data from codebase           | Static mockups           |
| **States**          | All interactive states                 | Design variations        |
| **Version Control** | Git (code)                             | Design tool (cloud)      |

**For NextLaBIS**:

- Use **Figma** for design exploration & hand-off
- Use **Storybook** for component documentation & QA

They complement each other.

---

## Maintenance

### Keep Stories in Sync with Components

When a component's prop interface changes:

1. Update the component
2. Update the story args
3. Add new stories if new states are possible

```bash
# Find all stories referencing a component
grep -r "BooleanForm" src/**/*.stories.tsx
```

### Cleanup Unused Stories

Delete story files when their components are removed.

---

## Summary

| Phase       | Storybook Usage                                     |
| ----------- | --------------------------------------------------- |
| **Phase 1** | Document components as you build (design reference) |
| **Phase 2** | Add visual regression testing (Chromatic)           |
| **Phase 3** | Integrate with design system documentation          |

Storybook amplifies the visual-first development approach by making component states explicit and testable.
