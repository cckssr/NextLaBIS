---
title: Data layer
description: Domain functions, entity model, mock data and helpers in src/lib.
sidebar:
  order: 6
covers:
  - nextapp/src/lib/spaces
  - nextapp/src/lib/projects
  - nextapp/src/lib/collections
  - nextapp/src/lib/objects
  - nextapp/src/lib/datasets
  - nextapp/src/lib/comments
  - nextapp/src/lib/dashboard
  - nextapp/src/lib/entities
  - nextapp/src/lib/model
  - nextapp/src/lib/mocks
  - nextapp/src/lib/utils
  - nextapp/src/types
---

Code: `nextapp/src/lib/`

## Structure of a domain

A domain is a folder such as `nextapp/src/lib/spaces/`:

| File                     | Content                                                                    |
| ------------------------ | -------------------------------------------------------------------------- |
| `model.ts`               | The shape a page gets, e.g. `SpaceOverview`                                |
| `get<Entity>Overview.ts` | Async function the page calls; returns `null` if the entity does not exist|
| `mockProvider.ts`        | Mock source, reads fixtures from `nextapp/src/lib/mocks/`                  |

| Domain        | Function                | Used by                              |
| ------------- | ----------------------- | ------------------------------------ |
| `spaces`      | `getSpaceOverview`      | Space page                           |
| `breadcrumbs` | `getBreadcrumbs`        | All entity pages                     |
| `objects`     | `getObjectOverview`     | Object page                          |
| `entities`    | `saveEntity`            | Saves the changes of any entity page, called by `/api/entities` |
| `entities`    | `getEntityList` | One page of a [long list](entity-views.md#long-lists) of objects or datasets, called by `/api/entities` |
| `entities`    | `createEntity`          | Creates an object, a collection, a project, a space, or a dataset, called by `/api/entities` |
| `entities`    | `getActionRights`, `freezeEntity`, `changeTags`, `getOwnTags`, `moveEntity`, `getMovePlaces`, `deleteEntity`, `restoreDeletion` | Menu of all entity pages, called by its [routes](routes.md) |
| `objects`     | `searchObjects` | Search of `/api/objects`: pickers for parents, children, and `OBJECT` properties |
| `objects`     | `getObjectTypeChoice`, `getNewObject` | Page for a new object |
| `projects`    | `getNewProject` | Page for a new project    |
| `spaces`      | `getCanCreateSpace` | Page for a new space  |
| `collections` | `getCollectionTypeChoice`, `getNewCollection` | Page for a new collection |
| `projects`    | `getProjectOverview`  | Project page                           |
| `collections` | `getCollectionOverview` | Collection page                      |
| `datasets`    | `getDatasetOverview`    | Dataset page                         |
| `datasets`    | `getDatasetTypeChoice`, `getNewDataset` | Pages for a [new dataset](entity-views.md#new-datasets) |
| `datasets`    | `startDatasetUpload`    | Checks a new dataset before the upload, called by `/api/uploads` |
| `files`       | `saveDatasetPart`, `saveEntityPart`, `finishEntityUpload`, `discardEntityUpload` | [Upload](entity-views.md#uploading-files) of files in parts, called by `/api/uploads` and `/api/files` |
| `files`       | `getFilesPage`, `getFilesTitle` | [Page with all files](entity-views.md#page-with-all-files) |
| `files`       | `changeFiles`, `getFilePreview` | [Changes](entity-views.md#folders-and-changes) of files, and their [preview](entity-views.md#image-preview), called by `/api/files` |
| `comments`    | `getComments`, `addComment` | [Comments](entity-views.md#comments) of collections, objects, and datasets; adding is called by `/api/entities` |
| `history`     | `getEntityHistory`, `getEntityState`, `getPastValues` | [History](entity-views.md#history) of all entities but spaces, their [state at an earlier time](entity-views.md#state-at-an-earlier-time), and old values for the form |
| `search`      | `getSearchPage`, `searchEntities`, `getFilterChoices` | [Search](search.md) for entities of every kind; the second is called by `/api/search`, the third by `/api/search/choices` |
| `masterdata`  | `getEntityType`, `saveTypeFields`, … | [Types](settings.md#types) of all kinds, property types, and [vocabularies](settings.md#vocabularies); changing is called by `/api/types`, `/api/property-types`, and `/api/vocabularies` |
| `access`      | `getServerAccess`, `getSpaceAccess`, … | [Users, groups, and roles](settings.md#users-groups-and-roles); changing is called by `/api/users`, `/api/groups`, and `/api/roles` |
| `eln`         | `getInventory`, `getCanChangeInventory`, `setSpaceUse` | [Inventory](settings.md#inventory); changing is called by `/api/inventory` |
| `events`      | `getEventLog`           | [Log](settings.md#log) of final deletions and freezes |
| `settings`    | `getServerInfo`         | [Versions and configuration](settings.md#about-this-server) of the server |
| `dashboard`   | `getDashboardOverview`  | Dashboard                            |

## Entity model

`nextapp/src/lib/model/OpenBISModel.ts` defines spaces, projects, collections, objects, datasets, role assignments and files with the current openBIS terms, for openBIS 7 and 20.10 alike. What differs between servers is in `ServerCapabilities` ([decision 13](../decisions/0013-support-openbis-20-10-and-7.md)).

- Relations are references (`EntityRef`) by permId. The identifier is only for display, because it changes when an entity moves. `OpenbisPermId` is a branded string, so a code cannot be passed where a permId is expected.
- `undefined` means not loaded, `null` means does not exist ([decision 14](../decisions/0014-link-entities-by-permid.md)). An object can lack a collection, a project or a space; a dataset has a collection, an object or both.
- Only spaces and projects have a description. For the other kinds it is a property, if the type defines one.

Lists and tables use the base types. For detail pages there are `OpenbisObjectDetail`, `OpenbisCollectionDetail` and `OpenbisDatasetDetail`, which also contain the property values, because the API returns those only on request.

For spaces, the code is the permId.

`nextapp/src/lib/entities/` holds rules that apply to all entity kinds, such as the sections of their pages ([Entity views](entity-views.md#frame-of-entity-pages)). `PropertiesOverview` in its `model.ts` is what every page with properties gets: assignments, objects to reference, and the key of the local draft, which is missing if the entity cannot be edited. `getEditAccess` finds out whether the user may edit an entity, and builds that key from server, user, and entity. `newEntity.ts` describes what the pages for new entities show and send, `entityCode.ts` which codes openBIS accepts.

## Mocks

**A production build contains no mock data.** `next.config.ts` replaces every import of `@/lib/mocks/…` with an empty module. The mock providers therefore read mocks only inside functions, never while a module loads, and import them with the alias `@/`; otherwise the build fails.

Fixtures are shared by the app and Storybook, so both show the same data. Good fixtures contain the awkward cases too: long names, empty lists, values that do not parse. Storybook pins "now" to 2026-03-01, so choose dates relative to that.

Property values come in the raw form openBIS 7.1 returns them: strings for single values (REAL in Java notation such as `1.0E-9`, TIMESTAMP in UTC as `2026-02-13 09:15:00 +0000`), JSON arrays for `ARRAY_*` and multi-value properties, permIds for `OBJECT`.

| File | Content |
| --- | --- |
| `mocks/objectTypes/` | One file per object type (`MockObjectType`): assignments, values per object, invalid values, reference targets. The types stand for different fields of physics (optics, electronics, microscopy, crystallography, thermal analysis, mechanics, magnetism, radiation detection, thermography), plus an ELN entry with openBIS 20.10 data (`$`-prefixed internal codes kept as the server returns them, MATERIAL) and are registered in `mockObjectTypes.ts`. |
| `mocks/collectionTypes/` | The same for collection types, including `COLLECTION` of the ELN. |
| `mocks/datasetTypes/` | The same for dataset types; values by dataset code. |
| `mocks/mockEntityProperties.ts` | Finds the assignments and values of a mock entity by its type; the mock providers read properties and names through it. |
| `mocks/objectTypes/mockObjectTypes.test.ts` | Checks that every stored value of object, collection and dataset types parses and resolves, and that the object types together cover every data type and assignment variant (patterns, plugins, multi-value, hidden, internal, widgets, sections). |
| `mocks/fieldCases/` | Field cases for the property field stories: `fieldCase(type, code, value)` picks one property of a mock object type with one stored value, `fieldCaseArgs` turns it into field props. One file per data type, named by state (`longLabel`, `locked`, `invalid`, …). |
| `mocks/mockPropertyTypes.ts` | All data types with assignments in sections, and raw value sets, including invalid stored values. |
| `mocks/mockMultilineText.ts`, `mockHyperlinkValues.ts`, `mockDateTimeValues.ts`, `dateTimeCases.ts`, `mockVocabularies.ts`, `mockObjectReferences.ts` (OBJECT and MATERIAL), `mockXmlValues.ts`, `mockJsonValues.ts` | Special values of single data types. |
| `mocks/entityBuilders.ts` | Builders for mock entities (`mockObject`, `mockDataset`, …). They derive identifier and references from the parent, so a mock only states what is special about it. |
| `mocks/mockEntities.ts` | All entities the mock providers can find, including the lab stock and the entity shapes. Objects state only parents and container, datasets only parents and components; the other ends are derived here, so both agree. `mockServer` is the server the data stands for. |
| `mocks/createdEntities.ts` | Spaces, projects, collections, objects, and datasets the user created, the names and sizes of uploaded files, and what the user changed: files and folders, links between objects, tags, comments, and frozen, moved, and deleted entities. `getMockSpaces`, `getMockProjects`, `getMockCollections`, `getMockObjects`, and `getMockDatasets` in `mockEntities.ts` return them with the others; every provider reads through these. |
| `mocks/mockPastEdits.ts`, `mockHistory.ts` | What users changed in some mock entities before today, and histories for stories. The mock provider of the history derives everything else from the entities themselves and from what the user changed since the server started. |
| `mocks/newEntityChecks.ts` | What the mock providers for new entities share: places, types to choose from, and the checks of property values that openBIS does. |
| `mocks/creatableTypes.ts` | The types a new object or collection can have, including those of the lab stock, which have only a name, and collection types without properties. |
| `mocks/mockLabStock.ts` | The space `LAB` with the instruments, chemicals and devices that `OBJECT` properties point to, so their links lead to a page. |
| `mocks/entityShapes/` | Entity shapes from real servers that are easy to forget: objects without collection, project or space, a moved object, components, relations by permId with "not loaded" vs "absent", datasets owned by an object, a collection or both, dataset kinds, roles with a level, AFS files, capabilities of openBIS 7 and 20.10. |
| `mocks/propertyValueCases.ts` | Every raw form of a value per data type, with the result its codec gives; cases where the codec differs from openBIS are marked as `deviation`. Run by `nextapp/src/lib/properties/codecs/propertyValueCases.test.ts`. |

The tensile test and thermography types adapt property codes and labels from [bam-masterdata](https://github.com/BAMresearch/bam-masterdata) (datamodel CC BY 4.0, © BAM); their files carry the attribution.

## Helpers

`nextapp/src/lib/utils/` holds small pure functions for dates, user names, file sizes, counts with their noun (`formatCount`), entity links (`entityHref`), and the search and sorting of tables (`tableRows.ts`). Formatting of property values does not belong there but in `nextapp/src/lib/properties/`.
