---
title: Project status
description: Current phase, state of each area, and known gaps. The only page with time-dependent statements.
---

This page is the only place in the documentation for statements that become outdated as the project grows. All other pages describe structure, responsibilities and rules that are independent of the progress. Plans are in the [epics](epics.md) and their issues.

## Phase

The project is in **Phase 1**: without `OPENBIS_URL`, the development server shows mock data on all pages ([decision 2](decisions/0002-build-the-ui-first-with-mock-data.md)). The first part of Phase 2, reading from openBIS, saving changes, and creating entities, is built alongside it. Releases and their changes are in the [changelog](../CHANGELOG.md).

## Areas

| Area | State |
| --- | --- |
| Navigation | Header, breadcrumbs, and side navigation with the tree of all entities built, also with `OPENBIS_URL` |
| Property fields | One field per data type, also for several values, and a rich text editor |
| Entity form | Built, used on the object, collection, and dataset pages; unsaved changes are kept in the browser |
| Space page | Built; with `OPENBIS_URL`, changes are saved in openBIS; with mock data, saving stores nothing |
| Object page | Built; with `OPENBIS_URL`, changes are saved in openBIS; with mock data, saving stores only parents, children, and comments, until the server restarts |
| Collection page | Built; with `OPENBIS_URL`, changes are saved in openBIS; with mock data, saving stores only comments, until the server restarts |
| Project page | Built; with `OPENBIS_URL`, changes are saved in openBIS; with mock data, saving stores nothing |
| Dataset page | Built; with `OPENBIS_URL`, changes are saved in openBIS; with mock data, saving stores only comments, until the server restarts |
| Menu of an entity | Tags, moving, freezing, and deleting built; with `OPENBIS_URL`, they are saved in openBIS; with mock data, they last until the server restarts |
| Page with all files of an entity | Built for collections, objects, and datasets, also with `OPENBIS_URL`; the search finds only names |
| History of an entity, and its state at an earlier time | Built for projects, collections, objects, and datasets, also with `OPENBIS_URL`; with mock data, only a few entities have past changes |
| New object, collection, project, space, dataset | Built; with `OPENBIS_URL`, they are created in openBIS; with mock data, they are lost when the server restarts, and editing them stores nothing |
| Dashboard | Spaces, and the pages opened last |
| Quick search in the header | Built, also with `OPENBIS_URL` |
| Search page | Text search in every kind, filters, and the advanced search, also with `OPENBIS_URL` |
| Settings | Object, collection, dataset, and property types, and also vocabularies can be read, and administrators can create, change, and delete them, also with `OPENBIS_URL`. Users can create and revoke access tokens; with mock data, these open nothing |
| User page | Placeholder |
| API adapter | Reads the server version, the user, everything the entity pages and the dashboard show, files, the history, and the navigation tree; searches entities of every kind; reads, creates, changes, and deletes types and property types; lists, creates, and revokes access tokens; creates objects, collections, projects, spaces, and datasets, uploads, moves, and deletes files, saves changes of entities, moves, freezes, and deletes them, changes their tags, and adds comments, for openBIS 7 and 20.10 |
| Authentication | Login with user and password and logout built, active with `OPENBIS_URL` |
| `/app/api/*` routes | Login, navigation tree, creating entities, saving changes, moving, freezing, deleting, tags, adding comments, search for objects to link, search for entities of every kind, pages of long lists, download, preview, and upload of files, changes of files, creating, changing, and deleting types and property types, and access tokens |

## Known gaps

A gap is removed from this list in the PR that closes it.

| Gap | Issue |
| --- | --- |
| Multi-value properties of the types MULTILINE_VARCHAR, XML, and JSON are read-only | no issue yet |
| The form does not check the pattern of a property (`pattern`, `patternType`); openBIS rejects such a value on saving | [#484](https://github.com/cckssr/NextLaBIS/issues/484) |
| Rich text: images cannot be added, only kept; their addresses need an openBIS session | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| Logout does not delete local drafts ([decision 19](decisions/0019-key-local-drafts-by-server-and-user.md)). It does not delete the recent searches either. The pages opened last and the open tabs have no user in their key | no issue yet |
| The tree loads all objects of an open collection on the server, because openBIS cannot sort by name; 3000 objects take 0.4 s. Pages load all files, parents, children, and datasets of an object at once | no issue yet |
| The number of rows per page of a long list is fixed | [#643](https://github.com/cckssr/NextLaBIS/issues/643) |
| Searches cannot look into the properties of linked objects. They cannot find objects *without* a certain parent or child, because openBIS cannot search for it. A text in quotes does not find the labels of vocabulary terms | [#68](https://github.com/cckssr/NextLaBIS/issues/68) |
| The page for the user is a placeholder, and the settings hold only the types, the vocabularies, and the access tokens | [#631](https://github.com/cckssr/NextLaBIS/issues/631) |
| The script of a property and semantic annotations can be set only in openBIS | [#66](https://github.com/cckssr/NextLaBIS/issues/66) |
| A new space cannot be made part of the inventory. The ELN can: it adds the space to its settings and gives the users of the other inventory spaces a role in it. Roles in a space can be assigned only in openBIS | [#790](https://github.com/cckssr/NextLaBIS/issues/790) |
| With home spaces, almost every user can create spaces, because openBIS allows it to the administrator of any space. Only [openBIS can restrict it](modules/openbis.md#rules-of-the-api); the form is then still offered, but refused | no issue yet |
| Without openBIS, the user in the header is a fixed text | [#61](https://github.com/cckssr/NextLaBIS/issues/61) |
| The tree shows what other users changed only after a reload, and an open tab keeps the old name of its entity | no issue yet |
| The type picker and the tree show all object types, regardless of the ELN settings *Show in drop downs* and *Show in lab notebook main menu* | [#704](https://github.com/cckssr/NextLaBIS/issues/704) |
| Parents and children ignore the ELN settings of the object type: name of the section, disabled section, and allowed and mandatory types | [#704](https://github.com/cckssr/NextLaBIS/issues/704) |
| Activities on the dashboard: heading only, no activity model | no issue yet |
| With mock data, the numbers of projects and collections on the dashboard include new ones only for new spaces | no issue yet |
| Dashboard uses the older view model `SpaceDisplayData` | [#48](https://github.com/cckssr/NextLaBIS/issues/48) |
| An object moves without its children and not directly into a space, a dataset cannot be moved, and several entities cannot be moved at once | [#92](https://github.com/cckssr/NextLaBIS/issues/92) |
| No page shows the trash; after the *Undo* of a deletion is gone, only the ELN can restore it | [#71](https://github.com/cckssr/NextLaBIS/issues/71) |
| An entity is frozen without its content; the ELN can freeze that along | [#63](https://github.com/cckssr/NextLaBIS/issues/63) |
| No page lists the tags of the user, and a tag cannot be renamed or deleted | [#83](https://github.com/cckssr/NextLaBIS/issues/83) |
| Container and components of objects, and all relations of datasets cannot be edited | [#144](https://github.com/cckssr/NextLaBIS/issues/144) |
| Notes that openBIS keeps for a link between parent and child are not shown | [#145](https://github.com/cckssr/NextLaBIS/issues/145) |
| Objects can be created only in a project or a collection, not directly in a space | no issue yet |
| A new dataset gets no parents, and is always of the kind `PHYSICAL` | [#158](https://github.com/cckssr/NextLaBIS/issues/158) |
| Files can only be downloaded one by one. Only images have a preview, and TIFF only with the extension `.tiff` on objects and collections | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| A file cannot be replaced, and its earlier versions are not shown. The trash has no page, only *Undo* right after the deletion | [#788](https://github.com/cckssr/NextLaBIS/issues/788) |
| Errors in the browser are not in the log of the server | no issue yet |
| No switch for dark mode; the app always starts in light mode | [#568](https://github.com/cckssr/NextLaBIS/issues/568) |

## Open decisions

| Topic | Constraint |
| --- | --- |
| Hosting of the app | Requires a Node.js server, because pages render on the server |
| Library for server state in the browser or global client state | Not needed while pages load all data on the server |
