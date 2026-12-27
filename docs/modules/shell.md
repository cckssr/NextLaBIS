---
title: App shell
description: Header, tabs, side navigation and breadcrumbs around every page.
sidebar:
  order: 2
covers:
  - nextapp/src/components/shell
  - nextapp/src/lib/breadcrumbs
  - nextapp/src/lib/navigation
---

Code: `nextapp/src/components/shell/`, `nextapp/src/lib/breadcrumbs/`, `nextapp/src/lib/navigation/`

| Component          | Role                                                                       |
| ------------------ | -------------------------------------------------------------------------- |
| `AppShellContent`  | Holds the open/closed state of the navigation and arranges the parts       |
| `TopNav`           | Header with title, main navigation, and user                               |
| `UserMenu`         | The user who is signed in, and "Sign out"                                  |
| `NotConnected`     | Notice in place of a page without real data                                |
| `PageError`        | Message when a page could not be loaded                                    |
| `EntityTabs`       | The entity pages that are open, second row of the header on wide screens   |
| `EntityTabsMenu`   | All open pages in a list, and "Close all"; replaces the tabs on phones     |
| `SideNav`          | Tree of the current page, with what the browser remembers                  |
| `NavigationTree`   | Tree from the spaces down to the objects                                   |
| `NavigationList`   | One whole level of the tree, shown in the drawer                           |
| `NavigationFilter` | Text field above the tree and the list                                     |
| `NavigationRows`   | Rows of the tree and the list: links, "Show more", states                  |
| `NavigationRecent` | The pages opened last, above the tree                                      |
| `Breadcrumbs`      | Trail from the space down to the current entity                            |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell*.

Pages that exist are links, not buttons with `router.push`: they open in a new tab, and a page with unsaved changes can stop them (see [Edit mode](entity-views.md#edit-mode-of-entity-pages)).

## Header

- **The title leads to the dashboard.** It is the name of the installation ([Configuration](configuration.md)), so it can have any length: it ends with "…" where the space ends, and only the logo stays if there is hardly any.
- **On phones the header has one row.** The title replaces the button to the dashboard, and a button with the number of open pages replaces the row of tabs. Its menu lists the pages and can keep or close the current one.

## Tabs of open pages

Several entities can be open next to each other. Each one has a tab below the main navigation, on every page of the app; on phones, an entry in the menu of open pages.

- **A tab is a link to a page.** The URL says which entity is shown, so reloading, bookmarks, and the back button work as without tabs. Only entity pages have tabs; any other page with an edit mode asks before unsaved changes are left.
- **A new page opens as a preview.** Its tab is in italics, and the next page takes its place, so that looking around in the tree does not fill the row. The pin, a double click, or the first unsaved change keeps the tab. Opening a page that has a tab shows that tab.
- **Unsaved changes stay with the tab.** Moving inside the app asks nothing; a dot marks the tab, and the page continues in edit mode when the user comes back. The local draft carries the changes ([decision 22](../decisions/0022-keep-tabs-as-links-and-drafts.md)). Only if the browser cannot store a draft does the page ask first.
- **Closing a tab asks nothing either.** A notification offers to reopen a tab with unsaved changes for ten seconds; later the entity page offers the draft itself.
- **A menu at the end of the row lists all open pages** and closes them together. The message about it can bring them back; it stays until it is dismissed if there are unsaved changes.
- **A tab shows its page where the user left it,** scrolled to the same place.
- **The current tab changes with the click,** not when the page has loaded, so several tabs can be closed in a row on a slow server.
- **The keyboard focus stays in the row** after pinning or closing. "Skip to content" is the first stop of every page and leads past the navigation and the tabs.
- **Tabs are sorted by dragging** or with Ctrl+Alt+Shift+arrow. A tab is a link, so it can also be dragged out of the row to open the page in the browser.
- **Ctrl+Alt+arrow opens the neighbouring tab,** also while typing. Browsers keep the shortcuts with Cmd and with digits for their own tabs; Alt with digits types brackets on many keyboards. The menu names the shortcuts.
- **Every browser tab has its own tabs** (`sessionStorage`), which survive a reload. A cookie tells the server whether to leave room for them, so the page does not jump.

The rules are pure functions in `lib/navigation/entityTabs.ts`; `useEntityTabs` holds the state. A page talks to its tab only through `useEntityTab` in `components/shared/EntityEdit/`, because areas do not import each other. The browser stores only paths; names are loaded with `getNavigationEntities`.

## Place of the page

The page is centered in the window, not in the space beside the navigation. Opening or widening the navigation moves the page only as far as the space is needed; on wide screens it does not move at all. The rule is in `AppShellContent.module.css`; pages set no outer width themselves.

## Breadcrumbs come from data

An entity URL contains only one id, so the parents cannot be read from the path. Each entity page calls `getBreadcrumbs(kind, id)` on the server and renders `Breadcrumbs` itself; the shell does not know the current entity. Each level shows its name, or its code without one, like the tree and the page title. An unknown entity gives an empty trail, not an error.

The trail always takes one line. Levels that do not fit, e.g. on a phone, move into a menu at the start, the top ones first, because the level right above the page is needed most.

## Navigation tree

The tree keeps the nesting of openBIS, but no level can push the others out of view:

- **Long levels are shortened.** A level with more than 12 entries shows the first ten. "Show 20 more" makes it longer in place; "Show all" opens the whole level in a drawer next to the tree, with codes and dates. The entity of the current page is always shown, even if it is further down, and scrolled into view when the page opens.
- **The pages opened last are above the tree.** Five at most, without the current page. The browser stores only their ids (`lib/navigation/recentPages.ts`); names are loaded each time, so they are current, and entities that are gone or not readable are left out. While filtering, the matches get the space.
- **One filter for the whole tree.** It stays above the tree and also finds entries in levels that were not open. Matches keep their parents; long levels stay shortened. Without the filter the tree is as it was before. "Show all" takes the filter over.
- **The drawer covers the page only while it is open.** It lies beside the navigation, so the page keeps its width, and it closes when an entry is opened.
- **Lab notebook and inventory are separate sections.** openBIS has no such separation, so each space carries its section as data (`section` of `NavigationNode`). Spaces without one follow below. The section titles stay in view while the tree scrolls, and a click on one scrolls to its section. Each section can be closed; the current page and matches of the filter open it.
- **The sort order applies to every level,** in both directions. Collections come before the objects next to them. "Changed" and "Created" use the dates of the entity itself: a new object does not move its collection up.
- **Datasets are not in the tree.** They are listed on the page of their object or collection, which the tree marks weakly while a dataset is open.
- **The browser remembers the navigation.** Open levels and sort order survive a reload (`localStorage`). Whether the navigation is open and how wide it is are cookies, which the layout of `(app)` reads: the server renders the page beside the navigation, so it does not jump. Both are in `lib/navigation/navigationState.ts`. "Close all levels" leaves only the way to the current page open.
- **The narrowest width shows all controls completely.** `NAVIGATION_WIDTH` has the limits; a story checks the narrowest one.
- **Small screens open the navigation separately.** It covers the page there, so it starts closed and closes when a page is chosen.
- **The closed navigation is hidden, not only moved away.** Its links cannot get the focus.

`NavigationTree` gets a function that loads one level (`LoadNavigationChildren` in `lib/navigation/model.ts`) and calls it when a level is opened. Sorting, filter and length are part of the query, because the browser does not have the complete level. With a filter, a level contains the matches and the nodes with a match below them (`hasMatchesBelow`), which the tree then opens. `selectNavigationChildren` answers such a query from a complete list.

The app passes three server functions from the layout of `(app)`: `getNavigationChildren` for a level, `getNavigationPath` for the place of the current page, and `getNavigationEntities` for the pages opened last. They are the swap point for the API. The shell reads the entity from the URL (`parseEntityHref`), because it stays while the pages change.

An object appears below its parents if they are in the same collection, below each of them if there are several. Parents somewhere else, such as a chemical in the inventory, would otherwise collect every object that used them. Such an object is listed directly in its collection. Objects without a space are not in the tree.
