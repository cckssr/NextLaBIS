---
title: Project status
description: Current phase, state of each area, and known gaps. The only page with time-dependent statements.
---

This page is the only place in the documentation for statements that become outdated as the project grows. All other pages describe structure, responsibilities and rules that are independent of the progress. Plans are in the [epics](epics.md) and their issues.

## Phase

The project is in **Phase 1**: without `OPENBIS_URL`, all pages show mock data ([decision 2](decisions/0002-build-the-ui-first-with-mock-data.md)). The first part of Phase 2, reading from openBIS, is built alongside it. There is no release.

## Areas

| Area | State |
| --- | --- |
| Navigation | Header, breadcrumbs, and side navigation with the tree of all entities built, mock data |
| Property fields | One field per data type, and a rich text editor; none for `ARRAY_*` and multi-value |
| Entity form | Built, used on the object, collection, and dataset pages; unsaved changes are kept in the browser |
| Space page | Built, mock data; saving stores nothing |
| Object page | Built; with `OPENBIS_URL` it shows real objects, read-only and without files; with mock data, saving stores only parents and children, until the server restarts |
| Collection page | Built, mock data; saving stores nothing |
| Project page | Built, mock data; saving stores nothing |
| Dataset page | Built, mock data; saving stores nothing |
| New object, collection, project | Built, mock data; they are lost when the server restarts, and editing them stores nothing |
| Dashboard | Spaces, mock data |
| Search, settings, user pages | Placeholder |
| API adapter | Reads the server version, the user, and an object with the levels above it, for openBIS 7 and 20.10; the object page uses it |
| Authentication | Login with user and password and logout built, active with `OPENBIS_URL`; every other page with entity data than the object page then shows a notice, because it is not connected yet |
| `/app/api/*` routes | Only the login |

## Known gaps

A gap is removed from this list in the PR that closes it.

| Gap | Issue |
| --- | --- |
| No field for `ARRAY_*` and multi-value properties; their values are read-only | [#607](https://github.com/cckssr/NextLaBIS/issues/607) |
| The form does not check the pattern of a property (`pattern`, `patternType`); openBIS rejects such a value on saving | [#484](https://github.com/cckssr/NextLaBIS/issues/484) |
| Rich text: images cannot be added, only kept; their addresses need an openBIS session | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| A project cannot be moved to another space | [#123](https://github.com/cckssr/NextLaBIS/issues/123) |
| After saving, the title and *Modified* of the page keep their old values, because nothing is stored and the page is not loaded again | [#39](https://github.com/cckssr/NextLaBIS/issues/39) |
| Saving does not detect concurrent changes to the same property | [#485](https://github.com/cckssr/NextLaBIS/issues/485) |
| Local drafts of all users share one key per entity, because server and user in the key are mock values ([decision 19](decisions/0019-key-local-drafts-by-server-and-user.md)); logout does not delete drafts. The pages opened last and the open tabs have no user in their key either | no issue yet |
| With `OPENBIS_URL`, an object opens only by its address or from another object: the tree, search, and the other pages are not connected. Its tab shows the permId instead of the name | no issue yet |
| With `OPENBIS_URL`, the object page does not say that openBIS 7 may have files directly on the object | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| The pages behind the header links other than the dashboard are placeholders | [#631](https://github.com/cckssr/NextLaBIS/issues/631) |
| *Create New Space* on the dashboard has no function | [#115](https://github.com/cckssr/NextLaBIS/issues/115) |
| Without openBIS, the user in the header is a fixed text | [#61](https://github.com/cckssr/NextLaBIS/issues/61) |
| The tree shows renamed and new entities only after a reload, and loads several open levels one after the other, because it uses server functions instead of API routes ([decision 21](decisions/0021-browser-requests-use-api-routes.md)) | no issue yet |
| The type picker and the tree show all object types, regardless of the ELN settings *Show in drop downs* and *Show in lab notebook main menu* | [#704](https://github.com/cckssr/NextLaBIS/issues/704) |
| Parents and children ignore the ELN settings of the object type: name of the section, disabled section, and allowed and mandatory types | [#704](https://github.com/cckssr/NextLaBIS/issues/704) |
| Which spaces belong to the inventory is mock data, not the setting of the openBIS ELN | no issue yet |
| Search on the dashboard has no function | [#275](https://github.com/cckssr/NextLaBIS/issues/275) |
| Activities on the dashboard: heading only, no activity model | no issue yet |
| The numbers of projects and collections on the dashboard do not include new ones, because its mock data is fixed | no issue yet |
| Dashboard uses the older view model `SpaceDisplayData` | [#48](https://github.com/cckssr/NextLaBIS/issues/48) |
| Entity pages do not check rights: everyone sees *Edit* | [#63](https://github.com/cckssr/NextLaBIS/issues/63) |
| Container and components of objects, and all relations of datasets cannot be edited | [#144](https://github.com/cckssr/NextLaBIS/issues/144) |
| Notes that openBIS keeps for a link between parent and child are not shown | no issue yet |
| Objects can be created only in a project or a collection, not directly in a space; datasets cannot be created | [#154](https://github.com/cckssr/NextLaBIS/issues/154) |
| Files are only listed: no preview, download or upload | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| No `loading.tsx`, and one `error.tsx` for all pages | [#29](https://github.com/cckssr/NextLaBIS/issues/29) |
| No switch for dark mode; the app always starts in light mode | [#568](https://github.com/cckssr/NextLaBIS/issues/568) |

## Open decisions

| Topic | Constraint |
| --- | --- |
| Hosting of the app | Requires a Node.js server, because pages render on the server |
| Library for server state in the browser or global client state | Not needed while pages load all data on the server |
