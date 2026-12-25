---
title: Storybook
description: Commands, conventions and limits of the component stories.
sidebar:
  order: 3
covers:
  - nextapp/.storybook
---

Storybook is where components are built, reviewed and tested. The published version is at [cckssr.github.io/NextLaBIS/storybook](https://cckssr.github.io/NextLaBIS/storybook/).

## Commands

Run in `nextapp/`:

```bash
npm run storybook        # http://localhost:6006
npm run test-storybook   # renders every story in headless Chromium
npm run build-storybook  # static build

npx storybook tools test run --changed  # affected stories, with accessibility report
```

The first test run needs `npx playwright install chromium-headless-shell`. If that is not possible, `PLAYWRIGHT_BROWSER_CHANNEL=chrome npm run test-storybook` uses the installed Google Chrome.

## How it relates to this documentation

Storybook and this site are two separate builds that are published together:

| | Storybook | This site |
| --- | --- | --- |
| Source | Stories and `.mdx` pages in `nextapp/src/` | Markdown in `docs/` |
| Built by | `npm run build-storybook` in `nextapp/` | `npm run build` in `docs-site/` |
| Published at | `/NextLaBIS/storybook/` | `/NextLaBIS/` |

On every push to `develop`, `.github/workflows/docs.yml` builds this site, builds Storybook into its `storybook/` folder and publishes both. In a PR, CI builds and tests Storybook but publishes nothing. The search of this site does not find Storybook content, and `npm run dev` in `docs-site/` does not include Storybook: its link leads to the published version.

## Conventions

- One file `<Name>.stories.tsx` next to each component. `npm run check-stories` enforces it.
- `title` is `<Area>/<Component>`, e.g. `Dashboard/SpaceCard`. Larger areas have groups in between: `Entities/Page`, `Entities/Tables`, `Properties/Fields`, `Properties/Form`, `Properties/Building blocks`, `Shared/EntityEdit`. `storySorts` in `nextapp/.storybook/main.ts` sets their order; add a new group there.
- One story per meaningful state: default, each variant, empty, long text, overflow, error.
- A story that reproduces a bug is named after it and mentions the issue.
- Data comes from `nextapp/src/lib/mocks/`.
- Property field stories take a field case (`nextapp/src/lib/mocks/fieldCases/`): a real property of a mock object type with a stored value. A story does not override label, description, `mandatory`, `readOnly` or the value; when it needs a long label or a locked field, a mock property with exactly that exists. Only UI state (mode, width, form errors, typing) is set in the story.
- When props or states change, the stories change in the same PR.

```tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { MyComponent } from "./MyComponent";

const meta = {
  title: "Shared/MyComponent",
  component: MyComponent,
  args: { label: "Wavelength (nm)" },
} satisfies Meta<typeof MyComponent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ErrorState: Story = {
  args: { error: "Enter a number" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Enter a number")).toBeVisible();
  },
};
```

`nextapp/src/components/properties/base/PropertyFieldShell.stories.tsx` is a complete example.

## Shared preview

`nextapp/.storybook/preview.ts` gives every story the app theme through the same `ThemeProvider` as the root layout, a light/dark switch, a locale switch and a time zone switch, and pins "now" to 2026-03-01 12:00 UTC so relative dates are stable. It imports the same global styles as the root layout; keep the two in sync. `nextapp/.storybook/preview.css` gives the stories on docs pages the background of the app. The story `Shared/RightsPill` → `CssCheck` fails if those styles stop loading.

## Limits

- Async Server Components cannot be rendered. Pass the data as props.
- Accessibility violations are reported but do not fail the tests.

## Introductions

A complex area gets an `.mdx` page next to its components, as the property fields have. Simple components need only their stories.
