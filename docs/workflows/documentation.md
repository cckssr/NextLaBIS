---
title: Documentation
description: Where each kind of information belongs, the writing rules, and how CI checks them.
sidebar:
  order: 6
covers:
  - docs-site
---

## One place for each fact

| Information                                  | Place                                                        |
| -------------------------------------------- | ------------------------------------------------------------ |
| Props, states and behaviour of a component   | Its stories; an `.mdx` page for complex areas                |
| How a module works and how to extend it      | `docs/modules/`                                              |
| How the parts fit together                   | `docs/architecture/`                                         |
| Working processes                            | `docs/workflows/`                                            |
| Why something was decided                    | `docs/decisions/`                                            |
| Meaning of a term                            | `docs/glossary.md`                                           |
| Why this line of code is the way it is       | A comment in the code                                        |
| Plans and open work                          | GitHub issues, not the documentation                         |

`README.md`, `CONTRIBUTING.md` and `CLAUDE.md` are entry points. They name the most important rules and link here for the rest.

## Rules

1. **A PR that changes a module updates its page.** Not in a later PR.
2. **Describe what exists.** Mark what is planned as planned and link the issue.
3. **Link instead of repeating.** If two pages need the same fact, one of them links.
4. **Explain what the code cannot show**: purpose, boundaries, reasons, pitfalls. Do not list props or retell functions.
5. **Name files with their path from the repository root**, in backticks, so the check can verify them.
6. **Write in English**, in short, plain sentences.
7. **Write technically and impersonally.** No "you" or "we", no rhetorical questions, no conversational phrases. Name the component, function or prop instead of paraphrasing it. The imperative is reserved for instructions and rules.

## Front matter

```yaml
---
title: Shared components
description: One sentence for search results and link previews.
covers: # module and workflow pages: the code this page describes
  - nextapp/src/components/shared
---
```

`title` replaces the first heading, so a page starts with text or a `##` heading. Decision records also have `status` and `date`.

## Diagrams

Write diagrams in Mermaid, so they can be reviewed as text and also render on GitHub. Do not set colours. Name the role of a box instead, e.g. `field["Property field"]:::ui`; `docs-site/src/styles/diagrams.css` gives every role a colour for light and dark mode.

| Role | Use it for |
| --- | --- |
| `ui` | Components and everything the user sees |
| `logic` | Functions, rules, checks |
| `state` | Data held by the app, mocks |
| `external` | openBIS, GitHub, the browser |
| `problem` | Errors |
| `planned` | Parts that do not exist yet or are not part of the app (dashed) |

Boxes without a role, such as decisions, are grey.

Keep a diagram to one idea and about ten boxes, and prefer top to bottom for longer chains: wide diagrams become unreadably small.

## What CI checks

`npm run check-docs` in `docs-site/` fails when

- a link leads to a missing file or heading,
- a page names a path that does not exist,
- a folder in `nextapp/src/components/`, `nextapp/src/lib/` or `nextapp/src/app/` is covered by no page,
- a Mermaid diagram has a syntax error, an unknown role or its own colours,
- a page contains "you", "we" or "our",
- a decision record lacks its number, status, date or sections, or is missing from the list,
- a feature in the [feature list](../ui-feature-list.md) neither links to an issue nor says "no issue yet",
- an epic of the feature list is missing in the [epic overview](../epics.md).

In a PR it also **warns** when covered code changed but its page did not. That is a reminder, not an error, because many changes do not affect what the page says.

## Commands

Run in `docs-site/`:

```bash
npm install
npm run dev         # preview with live reload
npm run check-docs  # the checks above
npm run build       # full build, as in CI
```

Links between pages are relative file paths such as `../glossary.md#types`, so they work on GitHub too. The build turns them into site URLs.
