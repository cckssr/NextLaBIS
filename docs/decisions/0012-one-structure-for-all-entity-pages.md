---
title: "12. One structure for all entity pages"
description: Every entity page has the same regions in the same order, stacked sections, and one edit mode.
date: 2026-12-24
status: accepted
sidebar:
  order: 12
---

## Context

Spaces, projects, collections, objects and datasets each have a page. They differ in content, but users move between them constantly, and most of the content is of the same kind: identification, properties, relations, lists of other entities. Pages built one by one would each get their own header, order and way of editing.

## Decision

- Every page has the same regions in the same order: breadcrumbs, header, identification, sections. A region that does not apply is left out, never moved.
- The title is the name of the entity if it has one, otherwise its code. The code is always visible, because the ELN generates codes such as `ENTRY17` that say nothing on their own.
- Sections are stacked, with links to them on the page.
- A page has one edit mode. Everything editable on it is saved together, in one update.
- Actions without a function are left out instead of shown disabled.

## Alternatives

- **Tabs within a page** keep it short, but hide validation errors and unsaved changes in an inactive tab, and relations cannot be seen next to properties. Tabs that hold several open entities are a different feature and not affected.
- **Editing per section** is simpler to build. Several saves per page mean several updates in openBIS, several checks for conflicts, and an entity that can end up half saved.

## Consequences

- The order of the sections is data (`nextapp/src/lib/entities/entitySections.ts`), not markup of the pages.
- Header, sections and the links to them are shared components; a page only supplies content.
- Long pages are normal. A section that can grow without limit, such as a table, has to page its content.
