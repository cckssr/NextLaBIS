---
title: Tech stack
description: Frameworks, libraries and tools in use, and why.
---

The technology choices reflect the goal of building a responsive, component-driven interface for openBIS while keeping the development experience approachable.

## Application Framework

- **Next.js 16** - Next.js App Router for file-based routing, server components, and hybrid static & dynamic rendering.
- **React 19** – Core UI library powering reusable components and client interactions.
- **TypeScript 6** – Adds static typing and better tooling for a growing contributor base. (TypeScript 7 waits for `typescript-eslint` support.)

## UI and Styling

- **Mantine 9** – Component library with accessible defaults, theming support, and rapid prototyping capabilities.
- **@tabler/icons-react** – Icon set used across layout and masterdata components.
- **CSS Modules** – Scoped styles for components where Mantine is not enough, see [Styling and theme](architecture/styling-and-theme.md).
- **@mantine/notifications** – Installed for user feedback, not used yet.

## State & Data

- **@mantine/form** – Stores values and errors of entity forms, see [Property fields and the form](architecture/property-fields-and-form.md#form-library).
- **Not decided yet** – A library for server state in the browser (e.g. TanStack Query) or for global client state (e.g. Zustand). Pages load data on the server, so neither is needed so far. Choosing one needs a [decision record](decisions/index.md).

## Tooling

- **ESLint 10** – Flat config with `@next/eslint-plugin-next`, `typescript-eslint` and `eslint-plugin-storybook`.
- **TypeScript ESLint** – Ensures consistent typing practices and prevents common pitfalls.
- **npm** – Package manager used for scripts and dependency management.

## Testing

- **Storybook 11** – Component workbench and living documentation; every component has stories (enforced by `check-stories`).
- **Vitest 5 browser mode + Playwright** – Renders every story in headless Chromium (`npm run test-storybook`).
- **Vitest 5 (Node)** – Unit tests of pure functions in `src/lib/`, next to the code as `<name>.test.ts` (`npm run test-unit`).
- **React Testing Library** – Planned for logic-heavy components that stories do not cover.

## Infrastructure (Roadmap)

- **Hosting of the app** – Not decided. It needs a Node.js server, because pages render on the server; static hosting is not an option.
- **GitHub Actions** – CI on Node 26 LTS (naming, stories, lint, typecheck, build, story tests), the documentation, and a weekly milestone progress report.
- **Astro Starlight + GitHub Pages** – Builds and publishes this documentation together with Storybook.

Refer back to this document as the stack evolves. Major changes should be proposed in an issue before implementation.
