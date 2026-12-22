---
title: "10. Write the documentation with Starlight"
description: Markdown in docs/, built with Astro Starlight and published next to Storybook.
date: 2026-12-22
status: accepted
sidebar:
  order: 10
---

## Context

The Markdown files in `docs/` had grown without structure: three of them described the Git workflow, some described plans as facts, and nothing noticed when they became outdated. Only Storybook was maintained reliably, because CI enforces it.

## Decision

- Pages stay Markdown files in `docs/`, readable on GitHub. The package `docs-site/` builds them with Astro Starlight.
- The site and Storybook are published together on GitHub Pages.
- Storybook documents components, this site documents everything between and around them.
- `check-docs` verifies links, code paths and coverage of the modules in CI.
- The documentation is in English only. End-user documentation follows after Phase 1.

## Alternatives

- **Fumadocs** fits Next.js, but brings Tailwind and follows Next.js major versions.
- **Docusaurus** offers versioned documentation, which we do not need, and is heavier.
- **Storybook pages only** need no new tool, but suit long texts and other audiences poorly.
- **GitHub wiki** cannot be reviewed in a PR or checked in CI.

## Consequences

- A second npm package with its own dependencies has to be kept up to date.
- Changing a module without its page is noticed in the PR, see [Documentation](../workflows/documentation.md).
