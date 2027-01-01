---
title: Decision records
description: How decisions are recorded, and the list of all of them.
sidebar:
  label: About decision records
  order: 0
---

A decision record says what was decided, why, and what follows from it. Code shows only the result; the record keeps people from reopening a question without knowing the reasons.

## List

| No.                                                           | Decision                                       | Status   |
| ------------------------------------------------------------- | ---------------------------------------------- | -------- |
| [1](0001-render-on-the-server-by-default.md)                  | Render on the server by default                | accepted |
| [2](0002-build-the-ui-first-with-mock-data.md)                | Build the UI first, with mock data             | accepted |
| [3](0003-use-mantine-as-the-only-ui-library.md)               | Use Mantine as the only UI library             | accepted |
| [4](0004-use-current-openbis-terms.md)                        | Use the current openBIS terms everywhere       | accepted |
| [5](0005-every-component-has-a-story.md)                      | Every component has a story                    | accepted |
| [6](0006-one-contract-and-codec-per-property-type.md)         | One field contract and one codec per data type | accepted |
| [7](0007-run-alongside-the-openbis-ui.md)                     | Run alongside the openBIS UI                   | accepted |
| [8](0008-support-openbis-7-only.md)                           | Support openBIS 7 only                         | superseded by 13 |
| [9](0009-integrate-on-develop-and-squash-merge.md)            | Integrate on develop and squash-merge          | accepted |
| [10](0010-write-the-documentation-with-starlight.md)          | Write the documentation with Starlight         | accepted |
| [11](0011-aim-for-a-complete-openbis-frontend.md)            | Aim for a complete openBIS frontend            | accepted |
| [12](0012-one-structure-for-all-entity-pages.md)              | One structure for all entity pages             | accepted |
| [13](0013-support-openbis-20-10-and-7.md)                     | Support openBIS 20.10 and 7                    | accepted |
| [14](0014-link-entities-by-permid.md)                         | Link entities by permId, `undefined` is not loaded | accepted |
| [15](0015-save-only-changed-properties.md)                    | Save only changed properties, compare first    | accepted |
| [16](0016-write-data-like-the-eln.md)                         | Write data like the ELN-LIMS UI                | accepted |
| [17](0017-classify-server-errors.md)                          | Classify server errors into six categories     | accepted |
| [18](0018-reuse-one-server-session-per-user.md)               | Reuse one server session per user              | accepted |
| [19](0019-key-local-drafts-by-server-and-user.md)             | Key local drafts by server, user and entity    | accepted |
| [20](0020-files-are-a-separate-model.md)                      | Files are a separate model                     | accepted |
| [21](0021-browser-requests-use-api-routes.md)                 | Browser requests use API routes                | accepted |
| [22](0022-keep-tabs-as-links-and-drafts.md)                   | Tabs are links, drafts carry unsaved changes   | accepted |
| [23](0023-edit-rich-text-with-tiptap.md)                      | Edit rich text with Tiptap, write HTML of the ELN | accepted |
| [24](0024-keep-browser-sessions-in-memory.md)                 | Keep browser sessions in memory                | accepted |
| [25](0025-ask-openbis-for-the-right-to-create.md)             | Ask openBIS for the right to create            | accepted |
| [26](0026-keep-the-branding-outside-the-app.md)               | Keep the branding outside the app              | accepted |
| [27](0027-release-usable-parts.md)                             | Release usable parts, tested on `main`         | accepted |
| [28](0028-upload-files-in-parts.md)                            | Upload files in parts through NextLaBIS        | accepted |
| [29](0029-put-administration-into-the-settings.md)            | Put administration into the settings           | accepted |

Decisions about single property fields are not listed here. They are numbered separately in the Storybook page [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs).

## When to write one

Write a record when a decision

- affects more than one module, or
- is expensive to change later, or
- rejects an alternative that others will suggest again.

Choices inside one component belong in a code comment or its Storybook page.

## How to write one

1. Copy the headings of an existing record: **Context**, **Decision**, **Consequences**. Add **Alternatives** if some were seriously considered.
2. Name the file `NNNN-short-title.md` with the next free number, and set `status` and `date` in the front matter.
3. Add it to the list above. `npm run check-docs` fails if it is missing.

An accepted record is not rewritten when the decision changes. Write a new one, set the old one to `superseded` and link both.
