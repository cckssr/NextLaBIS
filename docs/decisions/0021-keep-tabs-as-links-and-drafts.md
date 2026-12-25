---
title: "21. Tabs are links, and drafts carry unsaved changes"
description: Only the current page is mounted; a tab is its path, and local drafts bring unsaved changes back.
date: 2026-12-25
status: accepted
sidebar:
  order: 21
---

## Context

Users work on several entities at once, often with unsaved changes. The pages of all tabs could stay mounted in the background, or each page could be rebuilt when its tab is opened. In the ELN-LIMS UI, content in edit mode was lost when switching tabs until 20.10.13 (BIS-2418 in the [change log](https://openbis.readthedocs.io/en/7.x/system-documentation/changelog/CHANGELOG.html)).

## Decision

A tab is the path of an entity page. Only the current page is mounted, and the server renders it again when its tab is opened. Unsaved changes are brought back from the [local draft](../architecture/property-fields-and-form.md#local-drafts), the scroll position from memory.

## Alternatives

- **Keep the pages mounted with `cacheComponents` in Next.js.** It hides pages with React `Activity` instead of unmounting them, but keeps only three, and none after a reload. Drafts would still be needed.
- **Load entities into a client store and render all tabs in the browser.** Contradicts [decision 1](0001-render-on-the-server-by-default.md).

## Consequences

- The number of tabs costs nothing, and coming back shows current data. A value that changed in openBIS in the meantime appears as a conflict at its field.
- Everything a page has to keep needs a place in the draft or the URL. Opened sections and the focused field start over.
- Without storage in the browser, leaving a page with unsaved changes asks first.
