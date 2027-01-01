---
title: Coding standards
description: Rules for TypeScript, React, styling, accessibility, tests and terminology.
---

These rules apply to all code in `nextapp/`. Rules marked with **CI** are checked automatically.

## TypeScript

- Strict mode stays on. Fix type errors instead of suppressing them (**CI**).
- No `any`; use `unknown` or generics.
- Add TSDoc to exported functions, hooks, components and their props. Storybook shows it.
- Import from other folders of `src/` with the alias `@/`. Within an area (`components/<area>`, `lib/<domain>`), relative paths such as `../base/PropertyFieldShell` show that a file belongs to the same part.

## File names

Checked by `npm run check-naming` (**CI**).

| Artifact          | Convention             | Example                                          |
| ----------------- | ---------------------- | ------------------------------------------------ |
| Component         | `PascalCase.tsx`       | `PropertyFieldShell.tsx`                         |
| Server Component  | `.server.tsx`          | `DashboardHeader.server.tsx`                     |
| Client Component  | `.client.tsx`          | `AppShellContent.client.tsx`                     |
| Story             | `<Name>.stories.tsx`   | `SpaceCard.stories.tsx`                          |
| Storybook page    | `PascalCase.mdx`       | `PropertySystem.mdx`                             |
| Helper, hook      | `camelCase.ts`         | `datetimeFunctions.ts`                           |
| Unit test         | `<name>.test.ts`       | `formValues.test.ts`                             |
| Types             | `PascalCase.ts` or `model.ts` | `OpenBISModel.ts`, `model.ts`             |

## React

- Server Components by default; see [Rendering and data flow](architecture/rendering-and-data-flow.md#server-and-client).
- Components get data as props and do not fetch it.
- Keep components small. Logic without UI goes into hooks or helpers in `.ts` files, pure functions into `nextapp/src/lib/`, where they get unit tests.
- Export components and their props by name, not as default; only the files Next.js calls need a default export.
- Write a rule, a label, or a limit once. If two components need it, both import it.
- Use local state first. Introduce shared state only when several components need the same data.
- Use `useMemo` and `useCallback` only for a measured problem.

## Errors and log

- Let an error pass if the code cannot do anything about it; Next.js shows the error page and logs it.
- Log with `logger` on the server, never with `console`. See [Errors and logging](modules/logging.md).

## Styling

- Use Mantine components and theme tokens; no other UI or CSS framework ([decision 3](decisions/0003-use-mantine-as-the-only-ui-library.md)).
- If Mantine is not enough, use a CSS module next to the component. Do not add global CSS. See [Styling and theme](architecture/styling-and-theme.md).
- Design for small screens first and check the common breakpoints.

## Accessibility

- Everything interactive works with the keyboard and has a visible focus.
- Nothing that sticks to the window may cover what has the focus. The page keeps it below the headers and above the bar for saving; see [App shell](modules/shell.md#place-of-the-page).
- Icon-only buttons have a label.
- A change that only the eyes notice, such as the number of matches, is also written into an element with `role="status"`. The element is there from the start; only its text changes.
- Every page has its own title (`metadata`) and one `h1`, and no heading level is skipped. Screen readers read the title when the page changes. To make a heading look smaller, set `size`, not `order`.
- What a tooltip says is also in the page, visible or as `VisuallyHidden`, unless it repeats the label.
- Use semantic elements, and let Mantine connect labels, hints and errors to inputs.
- Do not lower the accessibility check level to silence a finding.

## Tests

- Components are tested through their stories: states as stories, behaviour in `play` functions (**CI**). See [Storybook](workflows/storybook.md).
- Pure functions in `nextapp/src/lib/` have unit tests next to the code, `<name>.test.ts`, run with `npm run test-unit` (**CI**).

## Terms

Use the current openBIS terms Object, Collection and Dataset, never Sample or Experiment ([decision 4](decisions/0004-use-current-openbis-terms.md)). New terms go into the [glossary](glossary.md).

## Comments

Explain why, not what. If a comment explains a decision that affects other modules, write a [decision record](decisions/index.md) instead.

One exception makes long markup readable: in the JSX of a component with several parts, a short comment above each part says what it shows or why it is there. `EntityEditBar.client.tsx` is the example:

```tsx
{/* List of the changed fields. */}
<Collapse expanded={listOpened}>
```

A component with a single part needs none.
