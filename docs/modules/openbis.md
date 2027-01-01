---
title: API adapter
description: The only code that talks to openBIS, and how it is tested with recorded answers.
sidebar:
  order: 7
covers:
  - nextapp/src/lib/openbis
---

Code: `nextapp/src/lib/openbis/`

The adapter calls the V3 API of openBIS and returns the [entity model](data-layer.md#entity-model). Legacy names such as `Sample` and everything that differs between openBIS 7 and 20.10 end here. Only domain functions in `nextapp/src/lib/` use it, and only on the server.

| File | Content |
| --- | --- |
| `rpc.ts` | `callOpenbis` (with a session) and `callPublic` (without one, e.g. for the login); `dto` builds a DTO of a request |
| `getServerCapabilities.ts` | Version of the server, known before login, and `checkRelease` for the exact release, known only after it ([decision 13](../decisions/0013-support-openbis-20-10-and-7.md)) |
| `getOpenbisServer.ts` | Address of the server from `OPENBIS_URL` ([Authentication](auth.md)) |
| `session.ts` | Login, logout, and the user of a session |
| `classifyError.ts`, `OpenbisError.ts` | Category of an error ([decision 17](../decisions/0017-classify-server-errors.md)) |
| `dto.ts` | Types of the DTOs, with the fields NextLaBIS reads |
| `dtoReader.ts` | Finds a DTO that openBIS sent only as a number |
| `toModel.ts` | Translates DTOs into the model |
| `fetchOptions.ts` | Parts of requests that several functions share |
| `searchCriteria.ts` | Parts of searches |
| `fetchEntityList.ts` | One page of the objects or datasets of a place, searched and sorted by openBIS |
| `fetch<Entity>Overview.ts`, `fetchDashboardOverview.ts` | Everything a page shows, with as few requests as possible |
| `fetchSpaceRoles.ts` | The role of the user in each space, and whether they may create spaces |
| `fetchEntityPath.ts` | The levels above an entity, for the breadcrumbs |
| `fetchNavigation*.ts`, `navigationNodes.ts` | The [navigation tree](shell.md#navigation-tree): a level, the entries with matches of the filter below them, a path, and entities by id |
| `fetchReferenceObjects.ts` | Objects that old values of `OBJECT` properties refer to |
| `fetchHistory.ts` | Every value and link an entity ever had, for its [history](entity-views.md#history) |
| `updateEntity.ts` | Saves an `EntityPatch` in one update, after comparing with the stored values |
| `addComment.ts` | Adds a comment to the [comment log](entity-views.md#comments) through `updateEntity` |
| `fetchPersons.ts` | Names of users by their IDs, for the authors of comments |
| `entityRequests.ts` | Names of the requests per entity kind; `sendUpdate` sends an update of any fields |
| `sendFreeze.ts` | Freezes an entity, or only its files |
| `sendMove.ts`, `fetchMovePlaces.ts` | Moves an entity, and lists where the user may move it |
| `sendDeletion.ts` | Deletes an entity, restores it from the trash, and deletes it there for good |
| `fetchTrash.ts` | Lists the [trash](settings.md#trash) |
| `sendTagPatch.ts`, `fetchOwnTags.ts` | Changes the tags of the user on an entity, and lists all tags of the user |
| `createEntity.ts` | Creates an object, a collection, a project, or a space in one request |
| `nextCode.ts` | The next code, as in the ELN |
| `fetchNewEntity.ts`, `fetchTypeChoice.ts` | What the pages for a new object or collection show |
| `fetchEntityType.ts`, `fetchPlaces.ts`, `fetchParent.ts` | Parts of these pages: a type, the places to choose from, and the object a new one is made from |
| `cleanRichText.ts` | Cleans the rich text among the values before they are sent |
| `findHiddenLinks.ts` | Finds links that saving would remove, because openBIS does not show them to the user |
| `saveFailure.ts` | Turns a refusal of openBIS into errors at the fields |
| `fetchRights.ts`, `fetchCanEdit.ts` | Whether the user may change or delete an entity |
| `createDataset.ts` | Checks a new dataset, [uploads](#uploading-files) its files, and creates it |
| `uploadAfsFile.ts` | [Uploads](#uploading-files) a file to an object or a collection |
| `fetchDatasetPlace.ts` | The object or collection of a new dataset, if the user may create one there |
| `fetchCanCreate.ts` | Where the user may create something ([decision 25](../decisions/0025-ask-openbis-for-the-right-to-create.md)) |
| `fetchInstanceId.ts` | Tells servers apart, for the key of local drafts |
| `searchLinkableObjects.ts` | Objects that can become a parent, a child, or the value of an `OBJECT` property |
| `searchAllKinds.ts`, `fetchSearchPage.ts` | The [search](search.md) for entities of every kind: the best results, and all of one kind page by page |
| `fetchSearchOptions.ts`, `searchFilterCriteria.ts` | The filters of the search: what they offer, and their criteria |
| `searchHit.ts` | Translates DTOs into results of a search |
| `objectPlace.ts` | Collection, project, or space an object is directly in |
| `changeAfsFiles.ts` | [Renames, moves, and deletes](#changing-files) files of an object or a collection, and creates folders |
| `afsFiles.ts`, `datasetFiles.ts` | The [file servers](#file-servers): list the files of an entity, and open one or its preview |
| `fetchInventorySpaces.ts` | Which spaces the ELN counts as inventory |

## Rules of the API

- **A repeated DTO is only a number.** openBIS writes each DTO once per answer and later only its `@id`. Such a field has the type `Ref` in `dto.ts`, so TypeScript demands `reader.read(…)`. Compare a `Ref` with `null`; a check for truth would also exclude the number 0.
- **`null` has two meanings.** A field that was not requested looks like a relation that does not exist. The `fetchOptions` in each DTO tell them apart; `toModel.ts` turns them into `undefined` and `null` ([decision 14](../decisions/0014-link-entities-by-permid.md)).
- **Hidden entities are missing without a hint.** An object the user may not see looks like an unknown one, and it is missing from the parents and children of others. A list of relations can therefore be incomplete, and must never be written back as a whole.
- **Not every object of a collection has a project.** A 20.10 server can be set up without objects in projects. The project then comes from the collection.
- **A space keeps its modification date** when something in it changes. The date of a project does change with new collections and objects in it, so the dashboard uses both.
- **A permId is unique only within a kind.** On 20.10, a project and a collection can have the same one, as `/DEFAULT/DEFAULT` and its collection do. Compare the kind as well (`navigationKey`, `toPlaceId`).
- **A relation can be limited.** Its fetch options take `from` and `count`, so one related entity is enough to know that there are some. A search with `count: 0` returns only the number.
- **A search for a part of a text ignores the case.** `?` and `*` are wildcards, and `\` escapes them. On openBIS 7, a search also finds the property `NAME` as `$NAME`.
- **The full-text search fails on a backslash** (`searchGlobally`), escaped or not, so `parseSearchWords` leaves it out. The search also reduces English words to their stem: "dots" finds "dot", and the value it names then does not contain the word.
- **Two texts in one full-text search are hardly ever found.** openBIS compares the results of both including their scores, and keeps only the equal ones.
- **On openBIS 7, a search in all properties also finds an object by the values of the objects it links to.** 20.10 finds it only by their ids.
- **A search for a property fails if the data type does not fit**, e.g. a number for a `VARCHAR`, or if no property has the code. A `DATE` must have no time zone, a `TIMESTAMP` needs one; without it, the zone of the server counts.
- **`SamplePropertySearchCriteria` is of no use.** 20.10 ignores its content and finds every object with a value, 7 accepts only the code and the permId. A `StringPropertySearchCriteria` finds a linked object by code and permId on both.
- **Spaces have no modifier and no date of the last change**, and spaces and projects no tags. Searching for these is an SQL error.
- **No text can end with a backslash** in a search, however it is escaped. `searchCriteria.ts` sends `?` for each, which stands for any character.
- **20.10 has no search for the permId of a dataset**, and answers with an error. It is the code of the dataset, so search for that.
- **openBIS cannot sort by name**, and cannot search for objects without parents in the same collection. The tree therefore loads all objects of a collection for one of its levels; 3000 objects are 6 MB from openBIS and took 0.4 s.
- **Pages need a second field to sort by.** Many entities can have the same date or type. openBIS 7 returns these in another order for each request, so a page could repeat some and leave out others. A field that openBIS does not know is ignored without an error.
- **A person does not know the roles of their groups.** The search for role assignments has them, but on 20.10 it also returns those of other users, and only administrators of a space or project may ask, so other users get no role there.
- **An update holds only what changes.** Fields left out stay as they are, and `null` clears a property. Both versions take the same requests.
- **Links are added and removed one by one.** Adding a link that exists, or removing one that does not, is no error.
- **Freezing has no way back.** openBIS ignores `freeze: false` without an error. It also ignores flags such as `freezeForChildren` on an entity that is not frozen, so `freeze: true` is always sent with them.
- **Only an administrator of the space or the server may freeze**, and `getRights` does not say so.
- **`frozen` alone stops edits and deletion of the entity**, but not new children, links, or content. Each of these has its own flag. Freezing a container freezes nothing in it.
- **Files of an object or collection have a lock of their own on openBIS 7**, `immutableDataDate`. `immutableData: true` sets it and needs only the right to change the entity; `freeze: true` sets it as well. It cannot be undone either: `false` is ignored without an error. Afterwards, the server for these files refuses even an administrator to add, change, or delete a file. A session that has just written files of the entity can go on for a minute or two. The files of objects in a locked collection are not locked. 20.10 has no such files and ignores the field without an error.
- **Tags belong to a user.** The API returns only the tags of the user who asks, even to an administrator. Their codes ignore the case, and cannot contain spaces, commas, or slashes.
- **Tags are changed from their own side** (`updateTags`, `createTags`). An update of the entity (`tagIds`) would need the right to edit it, and would change its modification date. In return, `updateTags` does not create unknown tags.
- **A new object needs its space**, even if its collection or project is given. openBIS adds the project of the collection itself.
- **The right to create a dataset is asked with a path as its permId**, e.g. `/LAB/PROJECT/NEW`, because datasets have no identifier. A made-up code gets an answer only for administrators.
- **openBIS generates no code that fits the ELN.** The service `as-eln-lims-api` counts the objects of one type on the whole server, but another type can have the same prefix. It counts nothing usable for collections. `nextCode.ts` therefore also searches for the highest number, and `createEntity.ts` tries the next one if a code is taken.
- **An entity in the trash keeps its code**, and no search finds it.
- **Only collections, objects, and datasets have a trash.** An object takes its components and datasets with it, a collection its objects and datasets, and a container its components; children stay. `revertDeletions` brings all of it back with its links, for whoever deleted it and for administrators. Projects and spaces are deleted at once, and only when they are empty, also in the trash.
- **A user sees only their own deletions in the trash,** an administrator of a space all that have something from it. An observer gets an error. Only an administrator of every space in a deletion can delete it for good.
- **A deletion names only what somebody deleted,** and counts what went along. For a dataset it has only the code. It does not say who it was.
- **An object cannot be restored while its collection is in the trash.** The error is one of the database layer, so `sendRestore` explains it. In one request, both come back, in any order. openBIS 7 restores a component without its container, and links them again when that comes back.
- **A final deletion fails if something in another deletion belongs to it.** openBIS names these deletions, but not for a collection. `forceDeletionOfDependentDeletions` would delete them as well, without saying what it was, so NextLaBIS does not use it.
- **openBIS confirms the deletion of an unknown entity.** It then returns no deletion, as for a project.
- **Moving an entity keeps its permId and changes its identifier.** The project and space of an object do not follow from its collection, so `sendMove.ts` sends all three.
- **Moving needs more rights on 20.10.** There, it takes a power user in both places; on openBIS 7, the right to change the entity is enough.
- **`frozen` does not stop a move.** The flags of the project or collection do, for moving in, moving out, and deleting what is in it.
- **openBIS names the reason of a refusal only in a text.** `saveFailure.ts` looks for the code of a property or its value in it; without a match, the text is shown in the bar.
- **`getRights` knows no spaces.** Changing a space needs the role `SPACE_ADMIN` or `INSTANCE_ADMIN`.
- **The administrator of any space can create spaces**, not only that of the server; `SPACE_ETL_SERVER` and `INSTANCE_ETL_SERVER` can as well. openBIS then makes the user the administrator of the new space, unless they are that of the server already. Nobody else gets a role in it.
- **With home spaces, almost every user can therefore create spaces.** The ELN makes each user it registers the administrator of a space of their own. They get no access to the data of others this way, but they can fill the server with spaces and take codes, which are unique on the whole server. The ELN shows its button only to administrators of the server, which hides the right but does not remove it; NextLaBIS shows it to everyone who has the right. To restrict it, the operator of openBIS adds the line `CREATE_SPACE: INSTANCE_ADMIN` to the file `etc/capabilities` of the application server and restarts it (tested with 7.1.0 and 20.10.13). NextLaBIS cannot ask for this setting, so it still offers the form, and openBIS refuses to save it.
- **openBIS hides linked objects without a hint**: those the user may not see, and those in the trash. A property with several objects then holds a shorter list, one with a single object looks unset, and saving it would remove the hidden links for good. The history still has them, those in the trash as a number instead of a permId, which no request resolves. `findHiddenLinks` compares both before saving, so changing a list of objects or an unset object property loads the history of the entity. On 20.10 the history does not load while a linked object is in the trash, so saving is refused without naming the reason. Once that object is deleted for good, 20.10 refuses every change of the properties of the object that links to it.
- **Rich text is cleaned before it is saved**, by the same rules as before it is shown. Images inside the text itself (`data:`) are refused, because they would fill the database.
- **Every failure is an `OpenbisError`**, also when openBIS does not answer. A login with a wrong password is no failure for openBIS: it returns `null`.

## File servers

Files are not in the application server, which answers all other requests ([decision 20](../decisions/0020-files-are-a-separate-model.md)). Both file servers are called at the address in `OPENBIS_URL`, under paths that the web server of openBIS passes on. If `OPENBIS_URL` leads directly to the application server, e.g. to its port 8080, the pages work, but have no files.

| Server | Files of | Path | Version |
| --- | --- | --- | --- |
| AFS | Objects, collections | `/afs-server` | 7 |
| Data store server (DSS) | Datasets of the kind `PHYSICAL` | `/datastore_server` | 7 and 20.10 |

- **AFS has an API of its own.** A list of files is text with one line per file. An owner without files is an error, because its folder is created with the first file.
- **The history has its own form of values.** Every value is text, a vocabulary term comes as `RED [COLOR]`, a material as `WATER [TYPE]`, and an array as JSON. `fetchHistory` turns them into the form of the properties. A property with several values has an entry for each.
- **The data store lists files with the V3 API**, without dates, and always all of them. For a container it answers with an error.
- **The data store reports a failed download with status 200** and a web page. Only a real file has the header `Content-Disposition`.
- **The session token is part of the address** of a download. It must not get into an error, a log, or the browser.

### Uploading files

Both servers take a file in parts, and NextLaBIS passes each part on as it arrives ([decision 28](../decisions/0028-upload-files-in-parts.md)). All of this is the same on 7.1.0 and 20.10.13, except that 20.10 has no AFS.

**A new dataset** takes three steps, as in the ELN:

1. Each part goes to `/datastore_server/session_workspace_file_upload`, into a folder with the id of the upload. This workspace belongs to the session. Sending a part again does no harm.
2. `createUploadedDataSet` of the data store makes a dataset of the folder. It must contain exactly one file or folder, so several files get the folder `DEFAULT` around them, as in the ELN.
3. openBIS chooses the code, which is also the permId. It adds the collection of the object itself.

- **If the data store refuses a dataset, it gives no reason, and the files are gone.** It says only `Could not process file …`; the reason is in its log. `checkDataset` therefore asks the application server before the upload: it creates a dataset without files together with a change to an object that does not exist. If that object is the only problem, openBIS would accept the dataset. Nothing stays, because openBIS carries out all or nothing. Missing mandatory values are not found that way, so NextLaBIS checks them itself.
- **The files of a dataset can never change.** Nothing can be added later.

**A file of an object or a collection** (AFS) gets a temporary name, `/.<id>.part`, until all parts are there. Then it is moved to its place.

- **A part that arrives after its file was removed creates the file again.** The browser cannot know whether its last part is still on the way to AFS, so the server waits for it before it removes a cancelled upload (`runningUploads.ts`).
- **Writing into an existing file does not shorten it**, so the end of a longer old file would stay. Moving refuses to overwrite.
- **AFS confirms a move that it did not carry out**, if a folder in the path is a file. The result is therefore checked.
- **The parts of one file must be sent one after the other.** AFS loses some that arrive at the same time. Different files can be sent together.
- **A part can have 10 MiB at most**, and names only certain characters (`uploadItems.ts`): no `&`, `*`, or `°`, and accents only as one character (NFC).
- **AFS keeps its trash and its snapshots among the files**, in `/.afs.trash` and `/.afs.snapshots`. The official UI creates snapshots. The list leaves both out, as well as temporary files.

### Changing files

Only AFS can change files. All of this was tested on 7.1.0.

- **Never move a folder into itself.** AFS confirms it, and then refuses every access to the files of this entity, even after a restart. `isPossibleMove` prevents it, in the browser and on the server.
- **Moving also renames**, creates missing folders, and refuses a path that is taken.
- **Deleting moves to `/.afs.trash`**, to the same path, and moving brings back from there. AFS puts two deleted folders with the same path together, so that bringing one back also brings back files of the other. If a file in the trash has the name of a folder in the path, AFS confirms the deletion and does nothing, but nobody can open or move the file afterwards. In both cases, `trashAfsEntry` first gives the file or folder a unique name.
- **AFS makes the preview of an image**, a JPEG of at most 1980 pixels, for PNG, JPEG, GIF, BMP, and TIFF up to 100 MB. For everything else, a damaged image, and the extension `.tif` instead of `.tiff`, the answer is empty.
- **The data store has no preview.** NextLaBIS shows the files of datasets themselves, if a browser can show their type.

### Who can upload

Both ways need the right to create datasets. Files of objects and collections also need the right to change these, and AFS asks for the right to create datasets only for the first file or folder of an entity. `getRights` follows the [capability role map](https://openbis.readthedocs.io/en/latest/system-documentation/configuration/optional-application-server-configuration.html#changing-the-capability-role-map) of the server, and so do the buttons of NextLaBIS. To take the upload from normal users, an administrator of openBIS adds this line to the file `capabilities` in the folder `etc` of the application server, and restarts it (tested on 7.1.0 and 20.10.13):

```
CREATE_DATASET: SPACE_POWER_USER
```

## Tests with recordings

`nextapp/recordings/` has complete answers of openBIS 7.1.0 and 20.10.13.1 to the requests of the adapter, and the texts of failed calls with the category they should get. They come from test servers with made-up data. The unit tests run the adapter with them, once per version.

| Recording | Special about it |
| --- | --- |
| `object-all.json` | A value for every data type the version has |
| `object-named-1.json` | Name, restricted OBJECT property, child that is also a component, dataset, MATERIAL on 20.10 |
| `object-named-2.json` | Parent and container |
| `object-shared.json` | No space, project, or collection |
| `history-object.json` | An object that was changed, linked, moved, and moved back by two users |
| `history-values.json` | The history of one value for most data types |
| `object-path-named-1.json` | The levels above `object-named-1.json` |
| `space.json`, `space-objects.json` | A space with projects, and its object without project |
| `project.json`, `project-objects.json` | A project with collections, its object without collection, and the one marked *Show in project overview* |
| `collection.json`, `collection-objects.json`, `collection-datasets.json` | A collection, its objects, and the datasets that belong to them |
| `dataset-container.json`, `dataset-child.json` | A dataset with components, and one with a parent |
| `dataset-files.json` | Folders, an empty file, and names with special characters |
| `dataset-path.json` | All levels, from the space to the dataset |

The recordings of objects are from the test data of the API spike, those of the history from objects made for them, and the others from the [mock data on a test server](#mock-data-on-a-test-server).

## Tests against a real server

`npm run test-openbis` in `nextapp/` runs the adapter against a real openBIS server and compares it with the raw answers. CI does this with openBIS 7 and 20.10 when the adapter changes ([CI](../workflows/ci.md#which-tests-run-when)). By hand, it also checks a new server.

### A server for the tests

With Docker, a script starts an empty openBIS server at `http://localhost:8088`, as CI does. The user is `admin`, the password `nextlabis-test`:

```bash
openbis-tests/server/start.sh 7.1.0
OPENBIS_PORT=8089 openbis-tests/server/start.sh 20.10.13   # next to the first one
npm run seed-openbis -- --write                            # fills it with the mock data
OPENBIS_VERSION=7.1.0 docker compose --file openbis-tests/server/compose.yaml down --volumes   # deletes it
```

The first start takes one to two minutes. The passwords are public, so the server is only reachable from the same computer, and must not hold real data.

### Running the tests

It needs three variables, in `nextapp/` in the file `.env.local`, which Git ignores, or in the shell:

```bash
OPENBIS_URL=http://localhost:8080
OPENBIS_TEST_USER=…
OPENBIS_TEST_PASSWORD=…
```

- **It changes no data** unless `OPENBIS_TEST_WRITE=1` is set. The only write is then one that openBIS must refuse, because its object does not exist.
- **The tests that write run after the others**, which compare lists and would find entities that come and go.
- **With `OPENBIS_TEST_WRITE=1`, it also tests saving, creating, uploading, moving, deleting, and the history of these changes**, in new spaces `NLB_TEST_…` that it deletes afterwards. This needs an administrator and the [mock data](#mock-data-on-a-test-server), so use it only on a test server.
- **With `OPENBIS_TEST_FREEZE=1`, it also tests freezing and tags.** openBIS can never delete what is frozen, so each run leaves a space `NLB_TEST_FROZEN_…` behind.
- **Every object the user sees is compared**, up to 300 (`OPENBIS_TEST_MAX_OBJECTS`): identifiers, relations, dates, properties, the assignments of its type, and the levels above it. The codecs must understand every value.
- **The same for spaces, projects, collections, and datasets:** the lists on their pages, the levels above them, and the numbers on the dashboard.
- **The history of these objects** must end with the values they have now.
- **Files** are listed for up to as many objects, collections, and datasets, and one of each is downloaded. This needs entities with files, and `OPENBIS_URL` with the web server in front of openBIS. If it leads directly to the application server, e.g. `http://localhost:8080`, these tests are skipped, and the output says why.
- **The navigation tree is opened completely**: every entity must be below each of its parents, and only there. The filter must find a selection of objects on every level.
- **The result depends on the data of the server.** The output says how many values of each data type were tested, and which types no object has.
- **Differences are named** with the object, the field, and both values. They can contain real data, so do not copy them into an issue.

### Only the search

```bash
npm run test-openbis-search                     # only the tests of the search
npm run time-openbis-search                     # how long searches take
npm run time-openbis-search -- --runs=10 cdse quantum
```

- **The tests of known values need `OPENBIS_TEST_WRITE=1`.** They create a type with a property for most data types, a vocabulary, and objects with special characters, long texts, numbers, dates, and links. Then they compare exactly which objects a text finds, and delete everything again. After an interrupted run, a type and a space `NLB_TEST_SEARCH_…` stay behind.
- **`OPENBIS_TEST_OTHER_USER` and `OPENBIS_TEST_OTHER_PASSWORD`** name a user with a role in any other space, who must find none of these objects. Without them, this test is skipped.
- **The times are the median of several runs**, one after the other, from this computer. The script changes nothing, and marks what takes longer than a second. Its words come from the names of objects; other words follow the options.

The tests are in `nextapp/openbis-tests/`. Every function that is added to the adapter gets a test there, next to its recordings.

## Mock data on a test server

`npm run seed-openbis` in `nextapp/` compares a server with the mock data; with `-- --write` it creates what is missing, and makes properties of its types optional if the mocks no longer demand them. Real pages can then be compared with the mock ones, and the live tests get a value for nearly every data type. It uses the same variables as the live tests, and the user must be an administrator of the server.

```bash
npm run seed-openbis             # shows what is missing, changes nothing
npm run seed-openbis -- --write  # creates or changes it
```

:::caution
Use it only on a test server. Its types, properties, and vocabularies are visible on the whole server, and there is no command to remove them.
:::

- **The server has to let the user add scripts**, for properties that openBIS computes. Otherwise it refuses the first script, and the run stops. Add `code-plugins.allowed-editing-users = system, admin` to the `service.properties` of the application server (in the Docker image `/etc/openbis/as/service.properties`), restart openBIS, and start the script again.
- **Everything it creates is marked with `NLB_`**: spaces, types, properties, vocabularies, scripts, tags, and datasets. Codes inside the spaces stay as in the mocks, e.g. `/NLB_SPACE_ONE/QD_CHAR_2024/QD_B1_001`. Properties that openBIS defines itself, such as `NAME`, are used as they are.
- **It never changes or deletes existing entities.** After an interrupted run, start it again. If a mock changes, its entity on the server keeps the old values.
- **Some things differ from the mocks**, and the output lists them: a mandatory property without a value gets the one of another entity, data types the version lacks are left out, and datasets are containers without files.
- **openBIS decides on dates, permIds, and the user**, so these always differ.

`planMockData.ts` in `nextapp/openbis-seed/` translates the mocks without a server, `seedOpenbis.ts` sends the requests. `npm run test-openbis` then also compares each of these objects with its mock. If the server refuses a new mock, correct the mock: it should have the form openBIS accepts.

## Update a recording

When the fetch options of a request change, record its answers again on both versions. The repository is public: a recording must not contain passwords, session tokens, or real data.
