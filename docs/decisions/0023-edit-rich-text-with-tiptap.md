---
title: "23. Edit rich text with Tiptap, write HTML of the ELN"
description: The editor for rich text, and how texts stay usable in the official UI.
date: 2026-12-25
status: accepted
sidebar:
  order: 23
---

## Context

The ELN-LIMS UI stores rich text as HTML, written by CKEditor 5 (version 18). NextLaBIS runs next to it ([decision 7](0007-run-alongside-the-openbis-ui.md)), so the same text is edited in both. An editor keeps only the HTML it knows, and removes the rest without a word as soon as the text is changed. Texts also come from older versions, imports, and scripts, and can contain any HTML.

## Decision

- The editor is Tiptap, through `@mantine/tiptap`. It takes over the theme, and its schema can be extended until it matches that of CKEditor.
- What is written is HTML that the editor of the ELN keeps, in its notation (e.g. `<figure class="table">`, list items without `<p>`). NextLaBIS adds no elements of its own. A link to an object is stored as its address in the ELN, not in NextLaBIS, so it works in both.
- A text is written only after a change. If a change would remove something, the user is told what, and decides.
- Stored HTML is cleaned with `sanitize-html` each time it is shown, on the server and in the browser with the same result.

## Consequences

- New formats are possible only if the editor of the ELN keeps them. A formula, for example, would have to be an image with its source in the alternative text.
- An update of the editor of the ELN has to be checked against `nextapp/src/lib/richText/`.
- Images are kept but cannot be added until files can be uploaded to openBIS: embedded images are refused by the ELN.

## Alternatives

- **CKEditor**, as in the ELN: licensed under the GPL or commercially, and its look and controls do not follow the Mantine theme. Its current versions also differ from version 18, so the same care for the HTML would be needed.
- **Markdown** or another own format: the official UI could not read it.
- **DOMPurify** for cleaning: needs a DOM, so the server would need jsdom to render a page.
