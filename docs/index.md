---
title: NextLaBIS documentation
description: Architecture, modules, workflows and decisions of the NextLaBIS web UI for openBIS.
---

NextLaBIS is a web frontend for the electronic lab notebook and LIMS [openBIS](https://openbis.ch/). This documentation is for people (and coding agents) who work on it. End-user documentation follows once there are real workflows to describe.

## Where to find what

| Question                                                  | Place                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| How is the app built, and how does data flow through it?  | [Architecture](architecture/overview.md)                       |
| What does this folder do, and what may it depend on?      | [Modules](modules/index.md)                                    |
| How do I build a feature, open a PR, release?             | [Workflows](workflows/development.md)                          |
| Why was it done this way?                                 | [Decisions](decisions/index.md)                                |
| What does this openBIS or project term mean?              | [Glossary](glossary.md)                                        |
| Which props and states does a component have?             | [Storybook](https://cckssr.github.io/NextLaBIS/storybook/)     |
| What do I have to do to change this documentation?        | [Documentation workflow](workflows/documentation.md)           |

## First steps

1. Install Node.js 26, the version CI uses.
2. Run `npm install` and `npm run dev` in `nextapp/`, then open <http://localhost:3000>.
3. Run `npm run storybook` in `nextapp/` to see every component at <http://localhost:6006>.
4. Read [Architecture overview](architecture/overview.md) and [Building a feature](workflows/development.md).
