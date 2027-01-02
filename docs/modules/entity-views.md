---
title: Entity views
description: The shared frame of entity pages, their tables and edit mode, and the components of the dashboard.
sidebar:
  order: 3
covers:
  - nextapp/src/components/entities
  - nextapp/src/components/dashboard
  - nextapp/src/lib/breadcrumbs
  - nextapp/src/lib/files
  - nextapp/src/lib/history
---

Code: `nextapp/src/components/entities/` (`page/` for the frame of a page, `tables/` for the lists on it, `actions/` for the menu in the header, `relations/` for the parents and children of an object, `comments/` for the comments, `history/` for the page with the past changes, `create/` for new entities, `upload/` to add files, `files/` to organise and show them), `nextapp/src/components/dashboard/`, `nextapp/src/lib/breadcrumbs/`, `nextapp/src/lib/files/`, `nextapp/src/lib/history/`

All entity pages share the components in `entities`. Components are Server Components unless they need interaction.

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Entities* and *Dashboard*.

## Frame of entity pages

`EntityPageLayout` arranges an entity page ([decision 12](../decisions/0012-one-structure-for-all-entity-pages.md)). It takes breadcrumbs, header, identification, and the sections by id, and puts them in order. Pages of collections, objects, and datasets use it through `EditableEntityPage`, which adds what these three have in common: the headers, the identification, the edit mode, and the *Properties* section. Their routes pass only breadcrumbs, name, and the sections that are special about their kind. Spaces and projects have no properties, but a description; their pages use `DescribedEntityPage`, which does the same with a *Description* section.

| Part | Role |
| --- | --- |
| `ENTITY_SECTIONS` in `nextapp/src/lib/entities/entitySections.ts` | Which sections an entity kind can have, and their order |
| `EntityPageLayout` | Regions of the page; order of the sections |
| `EditableEntityPage` | Page of an entity with properties: everything around the sections of its kind |
| `DescribedEntityPage` | The same for a space or a project, with `EntityDescription` instead of properties |
| `Breadcrumbs` | Trail from the space down to the current entity, see [Breadcrumbs](#breadcrumbs-come-from-data) |
| `EntityHeader` | Kind, name, code, type and tags; badges for frozen and shared entities and for the kind of a dataset; `actions` for *Edit* and the [menu](#actions-for-the-whole-entity) of the entity |
| `getEntityName` in `nextapp/src/lib/entities/getEntityName.ts` | Name of an entity: the property `$NAME` on openBIS 20.10, `NAME` on 7; `getInternalProperty` reads such properties of openBIS itself on both |
| `EntityStickyHeader` | Name, *Edit*, and a way back to the top; appears once the `EntityHeader` has scrolled away, except in very low windows (a phone on its side) |
| `EntityIdentification` | Identifier, permId, who registered and modified it when, with a link to the [history](#history), and from a dataset to its object or collection [at that time](#state-at-an-earlier-time); items an entity does not have are left out |
| `EntitySection` | Heading with the number of entries; content, empty state or error |
| `EntityPageNav` | Links to the sections, marks the current one |
| `EntityTable` | Entities listed in a section, see [Tables](#tables) |
| `EntityListTable` | Objects or datasets of a place, of which the page has only the first ones, see [Long lists](#long-lists) |
| `FileTable` | Files of a collection, an object, or a dataset, see [Tables](#tables) |
| `EntityComments` | Comments of a collection, an object, or a dataset, see [Comments](#comments) |
| `EntityNotFound` | Shown when a page calls `notFound()` |
| `EntityPageSkeleton` | Outline of the page while it loads |

- **The breadcrumbs show where an entity is**, so the header does not repeat it. An object without a space has no levels above it and gets the badge *Shared*.
- **The section id is also its anchor**, e.g. `/object/<permId>#parents`. Headings within a section, such as those of the property form, are passed as `headings` and need ids that are unique on the page.
- **The links stand next to the sections if the page area is at least 860px wide**, otherwise they are hidden. The width of the area counts, not that of the window, because the side navigation takes part of it.
- **Two headers cover the top of the window**, the app header and the sticky one. `--entity-page-top` in `EntityPageLayout.module.css` is where the visible area begins; anchors, focused fields, and the links next to the sections keep clear of it.
- **Sections open and close with their heading** (`CollapsibleSection`), also the identification and the sections of the property form. All are open at first, except the identification on small screens. A closed section stays mounted, so its input is not lost and is still saved. Before code focuses or scrolls to something on the page, it calls `revealInSections`, which opens the sections around it. Empty and failed sections do not close.
- **Properties without a value are left out in view mode**, with their headings and links. `EditableEntityPage` passes the values to `propertySectionLinks`, so the links are right before hydration.
- **An empty section is only its heading with *(0)***. It passes `emptyText` only to say more than that, e.g. which objects a project would list.
- **A failed section passes `error`**, so it is not mistaken for an empty one.
- **A section can have its own `title`** if the usual one would promise more than the list holds, e.g. *Objects without project* on the space page.

To add a section, add its id and title to `ENTITY_SECTION_TITLES` and place it in `ENTITY_SECTIONS`.

## Breadcrumbs come from data

An entity URL contains only one id, so the parents cannot be read from the path. Each entity page calls `getBreadcrumbs(kind, id)` on the server and renders `Breadcrumbs` itself. Each level shows its name, or its code without one, like the tree and the page title. An unknown entity gives an empty trail, not an error.

The trail always takes one line. Levels that do not fit, e.g. on a phone, move into a menu at the start, the top ones first, because the level right above the page is needed most.

## Actions for the whole entity

`EntityActionMenu` in the header holds what concerns the entity as a whole. An entry appears only if the user has the right to it. What is possible but has to wait, or is ruled out by a frozen entity, stays visible and says why.

| Entry | For | Shown to |
| --- | --- | --- |
| *Search in this space* | Spaces, projects, collections | Everyone who sees the entity |
| *New child*, *Duplicate* | Objects | Who may create objects at this place |
| *Edit tags* (`TagsDialog`) | Collections, objects, datasets | Everyone who sees the entity |
| *Move* (`MoveDialog`) | Projects, collections, objects | Who may change the entity; on openBIS 20.10, power users |
| *Show history* | All kinds but spaces | Everyone who sees the entity |
| *Freeze* (`FreezeDialog`) | All kinds | Administrators of the space or the server; only the files: who may change the entity |
| *Delete* (`DeleteDialog`) | All kinds | Power users; for a space, its administrators |

`getActionRights` in `nextapp/src/lib/entities/` loads who may move, freeze, and delete.

- **New child and Duplicate are links** to the page for a [new object](#creating-entities), so they also open in a new tab. *Show history* and *Search in this space* are links as well.
- **Tags are personal.** openBIS shows a tag only to its owner, so the dialog says that others do not see it, and suggests the tags the user already has. Changing them does not count as a change of the entity: it needs no right to edit, works on frozen entities, and leaves *Modified* as it is.
- **Freezing cannot be undone**, not even by an administrator of openBIS. The user therefore types the code of the entity. A notification with *Undo*, as for other actions, is not possible.
- **Freezing has two parts**, as in openBIS: the entity itself, and one flag for each kind of entity that can be added to it or removed (`FREEZE_FLAGS` in `nextapp/src/lib/entities/freezeState.ts`). As in the ELN, all flags are chosen at first except the one for children, so work with a frozen sample can go on.
- **Files can be frozen alone**, on openBIS 7, for objects and collections. Then nobody can add, change, or remove the files stored directly on them, but their properties stay editable. openBIS allows it to everyone who may change the entity, so users without an administrator role see *Freeze files* instead of *Freeze*. Freezing the entity includes its files.
- **What is in a frozen entity is not frozen.** The dialog says so.
- **A frozen entity can be locked further** with the same dialog, as long as a flag is left.
- **Moving takes along what openBIS takes along**: everything in a project or collection, and the datasets of an object, but not its children and components. The permId stays, so links and tabs still work. The dialog offers only places the user may use, without the current one. Nothing has to be confirmed, because the same dialog moves the entity back.
- **Collections, objects, and datasets go to the trash** of openBIS. The dialog lists what goes with them and asks for a reason, as the ELN does. Afterwards the page above opens, the tab of the entity closes, and a notification offers *Undo* (`DeletedNotice`).
- **Projects and spaces are deleted for good**, and only when they are empty, because openBIS has no trash for them. So the user types the code, as for freezing, and the entry is disabled while the page lists something in them. Content in the trash counts as well; openBIS then refuses, and the dialog says why.
- **Everything but the links waits while the page is being edited**, because the page loads again afterwards.

The menu sends its changes to the [routes](routes.md) below `/api/entities/<kind>/<permId>/`, which call `nextapp/src/lib/entities/runEntityAction.ts`.

## Tables

`EntityTable` shows entities of any kind; its rows are the entities themselves. Code and name link to the page of the entity, because the code of a dataset says nothing to a user.

- **Columns appear only if a row has a value for them**: name, type and description. The page asks for the object or collection the rows belong to with `ownerColumns`, because in most lists it would be the same in every row.
- **The name comes with the row** (`WithName`), because it is a property and openBIS returns properties only on request.
- **The search appears only for longer lists** (`ROWS_WITHOUT_SEARCH`). Short ones are read faster than searched.
- **A collection lists the datasets of its objects too**, with the object as a column. openBIS assigns them to both.
- **A project does not list all its objects**, only those marked *Show in project overview*, as in the openBIS ELN, and those without a collection, which no other page would list (`isInProjectOverview` in `nextapp/src/lib/projects/`).
- **Objects and datasets always show their parents and children**, objects also their datasets, even if there are none. Containers and components appear only if there are some, because most entities have neither; a dataset of the kind `CONTAINER` always shows its components.
- **Files of an object or a collection are not datasets** ([decision 20](../decisions/0020-files-are-a-separate-model.md)). `FileTable` lists them, one folder at a time. If the server has no such files (`ServerCapabilities.afs`), the pages of objects and collections have no *Files* section. A collection lists only the files stored on it, not those of its objects. The same table lists the files of a dataset; the kinds `CONTAINER` and `LINK` have none in openBIS.

### Long lists

A space, a project, or a collection can have thousands of objects, and a collection thousands of datasets. Its page gets only the first 100 of them (`LIST_PAGE_SIZE`) and their number (`ListPage`).

- **A list that fits is an `EntityTable`.** The browser has all rows, so it sorts and searches them itself.
- **For a longer one, the server does it** (`EntityListTable`). Sorting, each search, and the pages below the table ask `GET /api/entities/<kind>`; the first page needs no request.
- **It cannot be sorted by name, object, or collection**, because openBIS cannot. Codes are sorted as plain text there, so `QD_10` comes before `QD_2`.
- **The search needs all words**, each in the code, the name, the type, or the column with the object or collection.
- **The rows before stay, pale, while others are loading.** After an error, *Try again* asks for the same page again.
- **Relations are always complete**: parents, children, components, and the datasets of an object. Their edit mode needs all of them, and they are rarely long.

## Files

`getEntityFiles` in `nextapp/src/lib/files/` loads the files of an object, a collection, or a dataset. They are not part of the overview of the entity, for two reasons:

- **They come from other servers than the rest of the page.** If these fail, only the *Files* section shows an error (`filesError`).
- **Links load the overview in advance**, for the title of the page behind them. A list of files can be long, so it is loaded only when the page opens.

The name of a file is a link to `/api/files`, which sends the content through the NextLaBIS server. The browser cannot get it from openBIS, because the address there contains the session token ([decision 18](../decisions/0018-reuse-one-server-session-per-user.md)). The route passes the file on while it arrives, so its size does not matter, and always as a download: a file can be a web page with a script, which must not run as part of NextLaBIS.

### Folders and changes

- **The list shows one folder at a time**, folders first, and the search also finds files in the folders below. A dataset opens in the first folder with a choice, because its files are always in folders such as `original/DEFAULT`.
- **The open folder applies to the whole section**: *New folder* (`NewFolderButton`) and *Upload files* put things into it. They are next to the heading, so `useOpenFolder` keeps the folder for them and for the list.
- **The search finds only names**, not sizes or dates. Long lists have pages.
- **Files of objects and collections can be renamed, moved, and deleted**, and so can folders (`FileActionMenu`), by everyone who may change the entity, unless its files are frozen. Files of datasets never change.
- **Several files and folders can be selected** and then moved or deleted together (`FileSelectionBar`). *Select all* means everything the list shows, on all its pages. openBIS has no such operation, so NextLaBIS makes the changes one after the other (`runFileChanges`) and stops at the first that is refused. *Undo* brings back everything that was deleted.
- **Files and folders can be dragged** by the handle of their row (`FileDragHandle`) on a folder: in the list, in the path above it to move them out, or in the folder tree of the page with all files. A dragged row that is selected takes the other selected ones along. Any element becomes such a folder with `dropFolderProps`. Every move has *Undo*.
- **Deleted files go to the trash** of openBIS, and the notification has *Undo*. NextLaBIS has no list of the trash.
- **Nothing is ever overwritten.** A name that is taken is refused.

`changeFiles` in `nextapp/src/lib/files/` makes all changes, and the page loads the files again afterwards. `parseFileChange` checks each request on the server, because some changes [damage the files in openBIS](openbis.md#changing-files).

### Page with all files

*Open all files* (`AllFilesLink`) leads from the section to `/files` below the page of an object, a collection, or a dataset. `EntityFilesPage` shows the folders (`FolderTree`), the same `FileTable`, and the details of a file (`FileDetails`) next to each other. It is a page of the entity and not an entity of its own, because files have no type and no properties in openBIS.

- **The address names the folder and the file** (`filesHref`), so both can be shared, and the browser can go back. If one is gone, the page says so.
- **Opening a folder loads nothing.** The page has the list of all files, and only changes the address. `FolderInAddressContext` gives the open folder to everything that uses `useOpenFolder`, such as *Upload files*.
- **A click on a file shows its details** instead of downloading it, also if it has no preview. Without room for a third column, they open in a dialog, and the folders are only in the path above the list. The list has a download button for each file.

### Image preview

In the section, a click on an image shows it (`FilePreviewDialog`), with a button to download the original. There and in the details, another click enlarges the image to the whole window (`PreviewImage`). `getPreviewSource` decides which files have a preview, and where the image comes from:

| | Objects and collections | Datasets |
| --- | --- | --- |
| PNG, JPEG, GIF, BMP | Made by openBIS, up to 100 MB | The file itself, up to 25 MB |
| TIFF | Only with the extension `.tiff` | No |
| SVG, WebP | The file itself, up to 25 MB | The file itself, up to 25 MB |

`/api/files/preview` sends the image with a fixed type and without the right to run scripts, because an SVG can contain some.

### Uploading files

There are two ways to store files, and they are for different purposes:

| | Dataset | Files of an object or a collection |
| --- | --- | --- |
| Server | openBIS 7 and 20.10 | Only openBIS 7 |
| Starts with | *New dataset* in *Datasets* ([Creating entities](#creating-entities)) | *Upload files* in *Files* (`UploadFilesButton`) |
| Type and properties | Yes | No |
| Later changes | None, for good | Files can be [added, renamed, moved, and deleted](#folders-and-changes) |

Both use `UploadFiles` to choose files and to show the progress, and both send the files in parts through NextLaBIS ([decision 28](../decisions/0028-upload-files-in-parts.md)).

- **Files and whole folders can be dropped or chosen.** They keep their paths. `readChosenFiles` reads a dropped folder, because the usual way leaves out names such as `10:30.csv` without a word.
- **Files can also be dropped on the list of files** (`FileDropArea`). While files are dragged, the area covers the whole page, so that it can be hit in a long list, too. Without any files, a small one is always there. It opens the upload dialog, so that names are checked before anything is sent.
- **What openBIS would refuse is shown before the upload** (`findUploadErrors`): names with characters it does not accept, and names that are taken. Nothing is ever overwritten.
- **A part that gets lost is sent again**, twice at most. Then the upload stops, and says at which file. For an object or a collection, files that were complete by then stay; the others remain in the dialog.
- **Folders are uploaded only with their files.** The browser does not tell about an empty one, so a message says that there was nothing to upload.
- **Refused files can be renamed or removed**, one by one or all at once (`renameRefusedItems`). The list keeps showing the original name.
- **Leaving the page stops the upload**, and the page asks before (`UploadLeaveGuard`). For a dataset, nothing is created then.
- **The buttons appear only if the user has the right**, and if nothing is frozen for it ([who can upload](openbis.md#who-can-upload)).

## History

Every project, collection, object, and dataset has a page with everything that changed in it: `EntityHistoryPage` at `/<kind>/<permId>/history`. openBIS keeps no history of spaces.

openBIS does not store changes. It stores for each value and each link from when to when it was there, and who entered it. `nextapp/src/lib/history/` derives the changes from that, on the server:

| Part | Role |
| --- | --- |
| `getEntityHistory` | Loads the history, and the names of the linked entities that are shown |
| `readSaves` | Puts everything that starts or ends at the same moment into one save, with the values before and after |
| `groupSaves` | Joins saves in a row into one item of the timeline |
| `toHistoryChange`, `diffText` | Turn a stored value into what a user can compare, e.g. a long text into its changed words |
| `buildHistory` | Applies the filters, and cuts what the browser does not need |
| `buildState`, `getEntityState` | What was stored at a moment, and what is different today |
| `historyView.ts` | Reads and writes the addresses: filters, the time of a state, and old values to use |

- **One item is one piece of work.** Everything saved at once is one item. Saves of the same person with pauses of up to ten minutes are one item too, if all change only properties, only relations, only contents, or only datasets. The item shows the difference between the start and the end, and opens the single saves. So a script that registers a hundred objects takes one line. Moves, comments, and the registration always stand alone.
- **Who cleared a value or removed a link is not known**, because openBIS stores only the person who entered it ([#737](https://github.com/cckssr/NextLaBIS/issues/737)). The page says so and does not guess.
- **The way through the trash is no change.** openBIS adds a second entry for a link when the other entity is restored; `readSaves` joins the two.
- **The registration is one line**, because all its values are new. They open below it.
- **Filters are in the address**, so a filtered history can be shared. The history of a single property shows each of its values, without joining saves.
- **What openBIS does not record is named below the timeline**: freezing, tags, files, and the description of a project. Links to entities the user may not see, or that were deleted for good, are missing without a hint from openBIS.

### State at an earlier time

`EntityStatePage` at `/<kind>/<permId>/history/<milliseconds>` shows everything openBIS had stored of an entity at a moment. *Show state* leads there from each item of the history. A dataset links to its object, or its collection, at the time the dataset was registered: who evaluates a measurement needs the sample as it was then.

- **It uses the fields of the entity page.** A value that is another one today is marked like a changed field, with the value of today below it. *Only differences* hides the others.
- **It shows what was entered, not what was true in the lab.** A value that was entered a week later is missing in between. The page says so.
- **Linked entities open as they are today.** Only the links themselves are those of that time.
- **Computed properties are missing**, because openBIS keeps no old values of them.
- **"Use this value" selects an old value**, and a bar at the bottom counts them. *Edit with these values* opens the page of the entity in edit mode, with the old values as unsaved changes (`proposals` of `EntityPropertyFields`). Selecting and opening save nothing. Saving works as always, with the check of rights and conflicts, and adds a new entry to the history. The address has only the properties and the time (`?use=…&use=…&at=…`); the server looks up the values, so a link cannot bring in others. Unsaved changes of an earlier visit stay, and the old values are added to them, so values of different times can be combined.
- **There is no way to restore a whole state.** It would also undo corrections of other people that the user does not see.

## Access to a space

The section *Access* of a space lists who has which role in the space and its projects (`SpaceRoles`); its administrators add, change, and remove roles there (`AddRoleButton`). Roles for the whole server are not in it, because only administrators of the server could change them; a line below the table says so. Rules are the same as on the [pages of the settings](settings.md#users-groups-and-roles). openBIS 20.10 tells only administrators who has access, so others do not get the section.

## Comments

Pages of collections, objects, and datasets have a *Comments* section if the type has the comment log of the ELN (`XMLCOMMENTS`, on 20.10 `$XMLCOMMENTS`). The property itself is not shown among the others.

- **The format is the one of the ELN**, so both show the same comments: `<root><commentEntry date="…" person="…">text</commentEntry></root>`, with the time in milliseconds and the user ID. `nextapp/src/lib/comments/commentLog.ts` reads and extends it.
- **Existing comments are never rewritten.** A new one is put before the end of the stored text, which otherwise stays the same, character by character. A value that is not such a log is not changed; the section says that it cannot be read.
- **A comment is saved at once**, without the edit mode, but only by users who may edit the entity, and not if it is frozen.
- **Unsaved changes on the page stay.** The page loads again after a comment, with a newer modification date. `KeepEditModeContext` tells `EntityPageEditProvider` that this date belongs to the comment, so the edit mode does not start over.
- **Two comments at the same moment are both kept**: the server compares the log before writing, and adds the comment to the newer one.
- **Comments cannot be changed or deleted**, as in the ELN.
- **An open form of the ELN can remove a comment.** The ELN saves all values of its form, including the comments from when it was opened.

## Edit mode of entity pages

A page has one edit mode ([decision 12](../decisions/0012-one-structure-for-all-entity-pages.md)). `EntityEditProvider` holds it and wraps the page; everything editable inside registers as a part.

| Part | Role |
| --- | --- |
| `EntityEditProvider` | Mode, saving, errors without a field; shows the bar at the bottom in edit mode |
| `EntityPageEditProvider` | Connects the edit mode of a page to `/api/entities`, and loads the page again after saving |
| `EntityEditButton` | Starts editing; stands next to the menu in the header. A frozen entity has none, because its badge says so; in a form of its own, a note does |
| `EntityEditBar` | Changed fields and fields with errors, with links to them; *Discard* and *Save* (Ctrl/Cmd+S) |
| `EntityLeaveGuard` | Asks before the user leaves the page with unsaved changes |
| `useEntityEditPart` | Registers a component as an editable part, e.g. `EntityPropertyFields` or `EntityDescription` |
| `useLocalDraft` | Writes, finds, and deletes the [local draft](../architecture/property-fields-and-form.md#local-drafts) of a part |
| `EntityPatch` in `nextapp/src/lib/entities/entityPatch.ts` | Changes of all parts, sent in one update |

```mermaid
sequenceDiagram
  actor U as User
  participant E as EntityEditProvider
  participant P as Every part
  participant S as /api/entities
  U->>E: Save
  E->>P: prepare()
  P-->>E: changes, or null after showing errors
  alt a part returned null
    E->>P: focusFirstError()
    Note over E,S: Nothing is sent
  else
    E->>S: one EntityPatch
    S-->>E: result
    E->>P: applyResult(result)
    Note over E: Saved: load the page again
  end
```

- **They live in `nextapp/src/components/shared/EntityEdit/`**, because `properties` may not import from `entities`. Only `EntityPageEditProvider` is in `entities`. Its `key` contains the permId and the modification date, so the page starts over for another entity or a newer version.
- **Saving loads the page again**, because openBIS changes more than was sent: the name in the title and the breadcrumbs, *Modified*, computed properties. The saved values stay visible meanwhile, and editing can start again only on the new page, otherwise it would drop the first input. The keyboard focus returns to *Edit*.
- **A value that somebody else changed is not overwritten.** The patch says on which values it is based (`before`), and the server compares them with openBIS right before writing. If they differ, nothing is saved and the field shows both values. Changes to different properties of one entity do not get in each other's way.
- **openBIS has no lock**, so a change in the short time between comparing and writing goes unnoticed.
- **An expired session does not lead to the login page**, because the input would leave the screen. The bar says so, and the user can log in again in another tab and save.
- **Rights decide about *Edit***: the page asks openBIS whether the user may change this entity (`getEditAccess`).
- **A notification confirms, the page explains.** After saving and discarding a short notification says how many changes were affected; the one after discarding offers *Undo* for ten seconds, or until it is dismissed if the keyboard was used, because the button is many steps away then. Errors never appear as a notification: they stay in the bar and at the fields until they are solved.
- **Links and the back button wait while there are unsaved changes**, reloading and closing the tab open the browser's own dialog. `EntityLeaveGuard` listens to the browser, because Next.js cannot block a navigation. It does not see `router.push`, so navigation uses links. Browsers without the Navigation API go back without asking; the local draft still protects the changes.
- **A page with a tab does not ask inside the app** once its changes are stored in the browser. It reports them to the tab (`useEntityTab`) and restores them when the user comes back; see [Tabs of open pages](shell.md#tabs-of-open-pages).
- **State belongs to the provider of one page**, not to the app, so several entities can be open side by side.
- **The description of a space or project behaves like a rich text property.** `EntityDescription` puts it into the state of the property form (`DESCRIPTION_PROPERTY`), so it has the same local draft, *Undo*, and comparison with a value changed in openBIS. In the `EntityPatch` it is a field of its own, as in openBIS.
- **While a part is `locked`, editing cannot start and nothing can be saved**, e.g. until the user decides about a found draft.

### Parents and children of an object

`ObjectRelationFields` is one part of the edit mode per relation. It shows an `EntityTable` for reading, and a list of `RelatedObjectItem` with an `ObjectPicker` for editing.

- **Only the changes are saved** (`RelationPatch` with `add` and `remove`), never the whole list. openBIS leaves out objects the user may not see without saying so, and writing the list back would unlink them ([openBIS](openbis.md)).
- **Added and removed objects stay in the list, marked,** until they are saved. The number in the heading counts what is stored.
- **A link has two ends, and each object can be frozen** (`frozenForParents`, `frozenForChildren`). If the object of the page is frozen, nothing can be changed. If the other one is, its link has a lock, and the search does not offer it.
- **openBIS allows no circles.** The picker leaves out the object itself and those linked the other way round. Longer circles show only on saving, as an error in the bar.
- **A rich text can add a parent.** Who links an object in a text can also add it as a parent, which is off by default. The part with the parents offers this to the others as `parents` of `useEntityEdit`. The search for a link also finds objects that are frozen for children; openBIS then rejects the new parent on saving.
- **The server searches** (`/api/objects`), because the browser never has all objects.
- **Each relation has a local draft of its own**, next to that of the properties, so a user can open a parent and come back without losing changes.

A section that can be filled in edit mode is `editable`, so its content is there even with *(0)*. `shownEmpty` does the same for content that needs no edit mode, such as the area to drop files; only `editable` sections make *Edit* appear.

To make another part of a page editable, add its field to `EntityPatch` and `mergeEntityPatches`, and call `useEntityEditPart` in the component.

## Creating entities

New objects, collections, projects, spaces, and datasets are made on pages of their own below `/create`. An object, a collection, or a dataset takes two steps: its type, then the form of that type. A project or a space has no type, so it has only the form. Every choice is in the address (`newEntityHref`), so the form of a type in a collection can be a bookmark.

| Part | Role |
| --- | --- |
| `NewEntityButton` | *New project* on the page of a space, *New collection* on that of a project, *New object* on that of a project or collection, *New dataset* on that of a collection or object. *New child* and *Duplicate* are in the [menu](#actions-for-the-whole-entity) of an object |
| `NewEntityKindNav` | Switches between these pages, if the user comes from *Create* in the header |
| `NewEntitySkeleton` | Outline of these pages while they load |
| `EntityTypePicker` | The types, each a link to its form |
| `NewEntityForm` | The form for an object, a collection, or a dataset; an `EntityEditProvider` that starts in edit mode |
| `NewProjectForm`, `NewSpaceForm` | The same for a project and a space, with `NewEntityDescription` instead of properties; both use `NewDescribedEntityForm` |
| `NewSpaceUse` | Lab notebook or [inventory](settings.md#inventory), for administrators of a server with the ELN |
| `NewEntityFields` | Place and code, a part of the edit mode like the properties |
| `NewDatasetFiles` | The files of a dataset, instead of place and code |

For all of them, with some exceptions for [datasets](#new-datasets):

- **The place is the level above**: none for a space, a space for a project, a project for a collection, a project or a collection for an object. The levels above that follow from it. Only places where the user may create this kind are offered ([decision 25](../decisions/0025-ask-openbis-for-the-right-to-create.md)), and none that are frozen for it. The buttons on the entity pages follow the same rule.
- **The code can stay empty, except for spaces and projects.** The server gives the next one as in the ELN ([decision 16](../decisions/0016-write-data-like-the-eln.md)): by type for objects, `<PROJECT>_EXP_<n>` for collections. It gives none to spaces and projects.
- **A place is named by the path of its page** (`toPlaceId`), such as `/project/…`, because a project and a collection can have the same permId.
- **The browser sends the new entity to `/api/entities/<kind>`** (`requestCreation`). openBIS creates it completely or not at all, so an error leaves nothing behind. It appears in the bar or at its field, a code that is taken at the code, and everything typed stays.
- **What fits the place comes first in the type picker**: the type the collection is meant for (`DEFAULT_OBJECT_TYPE` of the ELN), then the types the place has already.
- **The search finds a type by its fields, too**, by their labels for users who do not know the types, and by their property codes.
- **The form leaves the page only after its draft is gone** (`onSaved` of `EntityEditProvider`). Leaving earlier would offer the saved values again as unsaved changes. Only properties have a draft; place, code, and the description of a space or project do not.
- **Properties that nobody can fill in are left out**, such as computed ones. A mandatory property without an editor stays visible. If it has no value, a notice above the form says that openBIS will refuse the entity, and why. The ELN cannot create such an entity either.

Only for spaces, because not everyone can create them ([who](openbis.md#rules-of-the-api)):

- **Only those who have the right are offered it**, on the dashboard and in `NewEntityKindNav`. Whoever else opens the address reads who can create a space, instead of filling in a form that openBIS refuses.
- **The form says who has access.** openBIS makes the user the administrator of the new space and gives nobody else a role.

Only for objects, because they come in series:

- **A duplicate starts with the values of its source** (`copyableProperties` in `nextapp/src/lib/entities/`), without values that have to be unique, comments, what openBIS computes, and what a script manages. Mandatory values of a script are taken over, because openBIS refuses the copy without them. The form sends all values, not only the changed ones.
- **A new child starts with its parent linked**, in the same project or collection. Nothing else is taken over, and the user can choose any type.
- **An object can be linked to parents and children at once**, with the same `ObjectRelationFields` as on its page.
- **A duplicate takes over the parents of its source, but not the children.** It comes from the same materials, but nothing was made from it. The user can remove the parents in the form. Parents that are frozen for children are left out.
- **_Create another_ duplicates the object just created.** The address then names the source, so a local draft of the form stays valid after a reload. The form confirms the last object itself, because a notification would cover the bar.

### New datasets

- **A dataset belongs to the object or collection the user came from.** There are often thousands, so the form offers no others, and *Create* in the header has no datasets.
- **It has no code to enter**, because openBIS chooses it.
- **Its files are mandatory**, because none can be added later. The form says so.
- **openBIS checks the values before the files are sent** (`/api/uploads`), so nobody waits for the upload of a large file to read that a value is wrong. Then the browser sends the files, and last it creates the dataset.

## Dashboard

| Component                | Role                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| `Header`                 | Title, and *Create New Space* for those who may ([creating entities](#creating-entities)) |
| `DashboardSkeleton`      | The dashboard while its spaces load                                    |
| `SpacesOverviewCard`     | The spaces changed last, with a link that shows all of them (`/dashboard?spaces=all`) |
| `LinkButton` | Link that looks like a button, for Server Components |
| `SpaceCard`              | One space: description, counts, tags (extra tags collapse into "+N"), rights if known; links to the space page |
| `RecentPagesCard`        | The pages opened last in this browser                                  |
| `ActivitiesOverviewCard` | Recent activities                                                      |

New views use the entity model from `nextapp/src/lib/model/OpenBISModel.ts`, not the older view models in `nextapp/src/types/openbis.ts`.
