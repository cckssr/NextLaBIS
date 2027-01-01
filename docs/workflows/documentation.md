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
| Current state, gaps, temporary limitations   | `docs/status.md`, and nowhere else                           |
| Plans, concepts and open work                | GitHub issues; `docs/epics.md` only lists the epics          |

`README.md`, `CONTRIBUTING.md` and `CLAUDE.md` are entry points. They name the most important rules and link here for the rest.

## Rules

1. **A PR that changes a module updates its page.** Not in a later PR.
2. **Separate structure, status and plan.** See the next section.
3. **Link instead of repeating.** If two pages need the same fact, one of them links.
4. **Explain what the code cannot show**: purpose, boundaries, reasons, pitfalls. Do not list props or retell functions.
5. **Name files with their path from the repository root**, in backticks, so the check can verify them.
6. **Write in English**, in short, plain sentences.
7. **Write technically and impersonally.** No "you" or "we", no rhetorical questions, no conversational phrases. Name the component, function or prop instead of paraphrasing it. The imperative is reserved for instructions and rules.

## Structure, status and plan

Every statement belongs to exactly one of three categories:

| Category | Question | Place | Changes |
| --- | --- | --- | --- |
| **Structure** | What is a part responsible for, and which rules apply? | Architecture, modules, workflows, glossary | With a design change |
| **Status** | What works, what is missing? | [Project status](../status.md) | With progress |
| **Plan** | What will be built, and how? | Epic and feature issues on GitHub | With planning |

- A limitation that disappears when work continues is **status**. It is listed only in *Known gaps*, with its issue, and removed by the PR that closes it.
- A limitation that follows from the design, such as async components in Storybook, is **structure** and stays on the page of its topic.
- The concept for a feature is written in its epic or issue. When the feature is built, the resulting structure goes to the module page, and decisions that affect several modules go to a decision record.
- Decision records are dated and may refer to the state at that time.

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
| `outside` | Parts that do not belong to the app, such as stories (dashed) |

Boxes without a role, such as decisions, are grey.

Keep a diagram to one idea and about ten boxes, and prefer top to bottom for longer chains: wide diagrams become unreadably small.

## What CI checks

`npm run check-docs` in `docs-site/` fails when

- a link leads to a missing file or heading,
- a page names a path that does not exist, also an `.mdx` page of Storybook (there relative to `nextapp/src/`),
- a link to Storybook, in a page or in the code, leads to a component or page that does not exist,
- a folder in `nextapp/src/components/`, `nextapp/src/lib/` or `nextapp/src/app/` is covered by no page,
- a Mermaid diagram has a syntax error, an unknown role or its own colours,
- a page contains "you", "we" or "our",
- a page other than the project status, also an `.mdx` page of Storybook, contains a time-dependent expression, such as "yet", "currently" or "planned",
- a known gap neither links to an issue nor says "no issue yet",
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
