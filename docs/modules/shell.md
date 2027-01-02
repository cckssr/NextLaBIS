---
title: App shell
description: Header, tabs, and side navigation around every page.
sidebar:
  order: 2
covers:
  - nextapp/src/components/shell
  - nextapp/src/lib/navigation
---

Code: `nextapp/src/components/shell/`, `nextapp/src/lib/navigation/`

| Folder | Component | Role |
| --- | --- | --- |
| – | `AppShellContent` | Holds the open/closed state of the navigation and arranges the parts |
| – | `PageError` | Message when a page could not be loaded or failed in the browser ([Errors and logging](logging.md)) |
| `header/` | `TopNav` | Header with title, main navigation, and user |
| `header/` | `UserMenu` | The user who is signed in, a link to the [access tokens](settings.md#access-tokens), and "Sign out" |
| `header/` | `SettingsMenu` | Menu with the pages of the [settings](settings.md) |
| `search/` | `QuickSearch` | [Search](search.md) for entities of every kind, in a window above the page |
| `tabs/` | `EntityTabs` | The entity pages that are open, second row of the header on wide screens |
| `tabs/` | `EntityTabsMenu` | All open pages in a list, and "Close all"; replaces the tabs on phones |
| `navigation/` | `SideNav` | Tree of the current page, with what the browser remembers |
| `navigation/` | `NavigationTree` | Tree from the spaces down to the objects |
| `navigation/` | `NavigationList` | One whole level of the tree, shown in the drawer |
| `navigation/` | `NavigationFilter` | Text field above the tree and the list |
| `navigation/` | `NavigationSortControl` | What the tree and the list are sorted by, and the direction |
| `navigation/` | `NavigationRows` | Rows of the tree and the list: links, "Show more", states |
| `navigation/` | `NavigationRecent` | The pages opened last, above the tree |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell*.

Pages that exist are links, not buttons with `router.push`: they open in a new tab, and a page with unsaved changes can stop them (see [Edit mode](entity-views.md#edit-mode-of-entity-pages)).

## Header

- **The title leads to the dashboard.** It is the name of the installation ([Configuration](configuration.md)), so it can have any length: it ends with "…" where the space ends, and only the logo stays if there is hardly any.
- **"Search" is a button, not a link:** it opens the [quick search](search.md) above the current page. It is marked on the [search page](search.md#the-search-page), to which the window leads. The icon at its right edge links straight to that page; on phones only the window has that link.
- **On phones the header has one row.** The title replaces the button to the dashboard, and a button with the number of open pages replaces the row of tabs. Its menu lists the pages and can keep or close the current one.

## Tabs of open pages

Several entities can be open next to each other. Each one has a tab below the main navigation, on every page of the app; on phones, an entry in the menu of open pages.

- **A tab is a link to a page.** The URL says which entity is shown, so reloading, bookmarks, and the back button work as without tabs. Only entity pages have tabs; any other page with an edit mode asks before unsaved changes are left.
- **A new page opens as a preview.** Its tab is in italics, and the next page takes its place, so that looking around in the tree does not fill the row. The pin, a double click, or the first unsaved change keeps the tab. Opening a page that has a tab shows that tab.
- **Unsaved changes stay with the tab.** Moving inside the app asks nothing; a dot marks the tab, and the page continues in edit mode when the user comes back. The local draft carries the changes ([decision 22](../decisions/0022-keep-tabs-as-links-and-drafts.md)). Only if the browser cannot store a draft does the page ask first.
- **Closing a tab asks nothing either.** A notification offers to reopen a tab with unsaved changes for ten seconds; later the entity page offers the draft itself.
- **A menu at the end of the row lists all open pages** and closes them together. The message about it can bring them back; it stays until it is dismissed if there are unsaved changes.
- **A tab shows its page where the user left it,** scrolled to the same place. While the page loads, its outline can be too short for that, so `trackScroll` follows as the page grows, until the user scrolls.
- **The current tab changes with the click,** not when the page has loaded, so several tabs can be closed in a row on a slow server.
- **The keyboard focus stays in the row** after pinning or closing. "Skip to content" is the first stop of every page and leads past the navigation and the tabs.
- **Tabs are sorted by dragging** or with Ctrl+Alt+Shift+arrow. A tab is a link, so it can also be dragged out of the row to open the page in the browser.
- **Ctrl+Alt+arrow opens the neighbouring tab,** also while typing. Browsers keep the shortcuts with Cmd and with digits for their own tabs; Alt with digits types brackets on many keyboards. The menu names the shortcuts.
- **Every browser tab has its own tabs** (`sessionStorage`), which survive a reload. A cookie tells the server whether to leave room for them, so the page does not jump.

The rules are pure functions in `lib/navigation/entityTabs.ts`; `useEntityTabs` holds the state. A page talks to its tab only through `useEntityTab` in `components/shared/EntityEdit/`, because areas do not import each other. The browser stores only paths; names are loaded from `/api/navigation/entities`.

## Place of the page

The page is centered in the window, not in the space beside the navigation. Opening or widening the navigation moves the page only as far as the space is needed; on wide screens it does not move at all. The rule is in `AppShellContent.module.css`; pages set no outer width themselves.

**The scrollbar does not move the page.** The shell always leaves room for it. On pages that are too short to scroll it is invisible; browsers without scroll-driven animations show an empty scrollbar there. Behind a modal, Mantine removes the scrollbar and fills its room. `scrollbar-gutter` is no alternative: short pages would move when a modal opens.

**The headers never cover the focus.** `AppShellContent.module.css` gives everything on the page that can have the focus a scroll margin of the height of the header, plus `--entity-sticky-header-height` if the page has a sticky header. The bar for saving adds a scroll padding below. A new part that sticks to the window takes back both for its own buttons, or the page moves with every step of the Tab key.

**After a link on the page was followed, the focus is on the new page.** The link is gone, so the browser would start over at the top of the window. A link in the header or the navigation keeps the focus.

## Navigation tree

The tree keeps the nesting of openBIS, but no level can push the others out of view:

- **Long levels are shortened.** A level with more than 12 entries shows the first ten. "Show 20 more" makes it longer in place; "Show all" opens the whole level in a drawer next to the tree, with codes and dates. The entity of the current page is always shown, even if it is further down, and scrolled into view when the page opens.
- **The pages opened last are above the tree.** Five at most, without the current page. The dashboard lists them, too (`useRecentPages` in `components/shared`). The browser stores only their ids (`lib/navigation/recentPages.ts`); names are loaded each time, so they are current, and entities that are gone or not readable are left out. While filtering, the matches get the space.
- **One filter for the whole tree.** It stays above the tree and also finds entries in levels that were not open. Matches keep their parents; long levels stay shortened. Without the filter the tree is as it was before. "Show all" takes the filter over.
- **The drawer covers the page only while it is open.** It lies beside the navigation, so the page keeps its width, and it closes when an entry is opened.
- **Lab notebook and inventory are separate sections.** openBIS has no such separation, so each space carries its section as data (`section` of `NavigationNode`). Spaces without one follow below. The section titles stay in view while the tree scrolls, and a click on one scrolls to its section. Each section can be closed; the current page and matches of the filter open it.
- **The sort order applies to every level,** in both directions. Collections come before the objects next to them. "Changed" and "Created" use the dates of the entity itself: a new object does not move its collection up.
- **Datasets are not in the tree.** They are listed on the page of their object or collection, which the tree marks weakly while a dataset is open.
- **The browser remembers the navigation.** Open levels and sort order survive a reload (`localStorage`). Whether the navigation is open and how wide it is are cookies, which the layout of `(app)` reads: the server renders the page beside the navigation, so it does not jump. Both are in `lib/navigation/navigationState.ts`. "Close all levels" leaves only the way to the current page open.
- **The narrowest width shows all controls completely.** `NAVIGATION_WIDTH` has the limits; a story checks the narrowest one.
- **Small screens open the navigation separately.** It covers the page there, so it starts closed and closes when a page is chosen. As long as it is open, the page behind it cannot get the focus.
- **The closed navigation is hidden, not only moved away.** Its links cannot get the focus.

`NavigationTree` gets a function that loads one level (`LoadNavigationChildren` in `lib/navigation/model.ts`) and calls it when a level is opened. Sorting, filter and length are part of the query, because the browser does not have the complete level. With a filter, a level contains the matches and the nodes with a match below them (`hasMatchesBelow`), which the tree then opens. `selectNavigationChildren` answers such a query from a complete list.

The browser keeps the levels it has loaded. After an entity was created, saved, moved, deleted, or restored, `announceNavigationChange` (`lib/navigation/navigationChange.ts`) makes the tree load them again; the old levels stay visible until then.

In the app, the functions of `lib/navigation/navigationRequests.ts` load the data from three routes under `/api/navigation/`; stories pass their own:

| Route | Domain function | Content |
| --- | --- | --- |
| `children` | `getNavigationChildren` | A level |
| `path` | `getNavigationPath` | The place of the current page |
| `entities` | `getNavigationEntities` | The open tabs and the pages opened last |

The domain functions are the swap point between mock data and openBIS. If the session has ended, the login page opens, as for a page. The shell reads the entity from the URL (`parseEntityHref`), because it stays while the pages change.

With openBIS, the sections follow the setting *Inventory Spaces* of its ELN, and the defaults of the ELN if nobody saved the setting or the user may not see it.

An object appears below its parents if they are in the same collection, below each of them if there are several. Parents somewhere else, such as a chemical in the inventory, would otherwise collect every object that used them. Such an object is listed directly in its collection. Objects without a space are not in the tree.
