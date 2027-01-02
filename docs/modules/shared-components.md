---
title: Shared components
description: Components used by several areas, such as tables and collapsible sections, and when a component belongs here.
sidebar:
  order: 5
covers:
  - nextapp/src/components/shared
  - nextapp/src/lib/richText
---

Code: `nextapp/src/components/shared/`

| Component       | Use it for                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `SortableTable` | Every table of entities: sorting, search, column definitions (`ColumnDef`)                      |
| `CollapsibleSection` | Part of a page that its heading opens and closes; `revealInSections` opens it from code |
| `CopyTextButton` | Button that copies a text, e.g. a code or a property value, and confirms it |
| `ErrorCode` | Code of an error on the server, to copy; see [Errors and logging](logging.md) |
| `AppLogo` | Logo of the operator or the icon of the app, beside the name of the app ([Branding](branding.md)) |
| `OperatorNotice`, `OperatorLinks` | Notice and links of the operator, on every page and on the login page ([Branding](branding.md#notice-to-all-users), [Configuration](configuration.md)) |
| `LoadingPage` | Frame of the outline that a `loading.tsx` shows, see [Routes](routes.md#while-a-page-loads) |
| `EntityEdit/`   | Edit mode of an entity page, see [Entity views](entity-views.md#edit-mode-of-entity-pages)      |
| `RichText/`     | Formatted text of openBIS: `RichTextView` shows it, `RichTextInput` edits it, see [Rich text](#rich-text) |
| `RightsPill`    | A role, e.g. of the user in a space (Administrator, Power user, …), with its rights in a tooltip    |
| `TagPill`       | One tag                                                                                         |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shared*.

## When a component belongs here

Move a component to `shared` when a second area needs it, not in advance. A shared component knows nothing about a specific page, takes all data as props and lives in its own folder with styles and stories.

`SortableTable` tells screen readers by which column it is sorted, and how many rows a search has found.

`SortableTable` accepts only strings, numbers and booleans as cell values. Convert dates and users before passing them in, as `EntityTable` does. Its search and sorting are pure functions in `nextapp/src/lib/utils/tableRows.ts`. With `server`, it has only a part of the rows and leaves both to the server. A column with `linkKey` links its cells to the URL in that field. If the value to show does not sort well, such as a date in the display locale, sort by `key` and show the field in `displayKey`. `render` replaces what a cell shows, e.g. by a button, `sticky` keeps a column such as a menu in view on narrow screens, and `firstKey` keeps some rows on top, such as folders. `searchable: false` keeps a column out of the search, `heading` replaces a heading, e.g. by a checkbox, and `pageSize` shows long lists in pages (`TablePager`). `rowProps` adds attributes to rows, e.g. to drop something on them. `highlight` shows words in bold, e.g. those of a search.

## Rich text

openBIS stores rich text as HTML, written by the ELN ([decision 23](../decisions/0023-edit-rich-text-with-tiptap.md)). Never put a stored text into the page yourself; use `RichTextView`, which cleans it, or `toPlainText` where only text fits, such as a table cell.

`RichTextInput` loads the editor on demand. Its parts are only used by it. The functions behind it are in `nextapp/src/lib/richText/`:

| File                    | Content                                                                          |
| ----------------------- | -------------------------------------------------------------------------------- |
| `richTextValue.ts`      | Tells HTML from plain text, `toPlainText`; small, because every form uses it     |
| `safeHtml.ts`           | Cleans stored HTML for display and for the editor                                |
| `storedHtml.ts`         | Converts between the HTML of the ELN and that of the editor; cleans pasted text  |
| `objectLink.ts`         | Address of an object in the ELN, and the page of NextLaBIS for it                |
| `extensions.ts`         | What the editor knows: every element and style that it keeps                     |
| `throughEditor.ts`      | What the editor would write for a text without a change                          |
| `findLostFormatting.ts` | Names what an edit would remove from a text                                      |

### Links to objects

A text stores a link to an object as its address in the ELN, with the permId: `/openbis/webapp/eln-lims/?menuUniqueId=null&viewName=showViewSamplePageFromPermId&viewData=<permId>`. The ELN of openBIS 7.1 and 20.10 keeps it when it saves the text, and opens the object on a click.

- **NextLaBIS opens its own page instead**, in the same tab. This also holds for links that users have copied from the ELN. All other links open in a new tab.
- **The address has no server**, because openBIS can have several names. If an address names one, it counts only if it is that of `OPENBIS_URL`; `RichTextNavigationProvider` passes it on from the layout. Another server can have other objects with the same permId.
- **An address of an object page of NextLaBIS is stored as that of the ELN**, when it is pasted with a text or entered in the form of a link (`toStoredAddress`).
- **`RichTextInput` gets the form to choose the object as `objectForm`**, because the search belongs to the [property fields](properties.md) (`ObjectLinkForm`). Without it, the button is missing.

### New elements

To support another element, add it to `extensions.ts` and to the allowed elements in `safeHtml.ts`, and check that the editor of the ELN keeps it. `richText.test.ts` holds HTML as the ELN writes it; every example must come out unchanged.
