---
title: Settings
description: Pages for the types, users, groups, and roles of the server, how administrators change them, where all administration belongs, and how to add a page.
sidebar:
  order: 9
covers:
  - nextapp/src/components/settings
  - nextapp/src/lib/settings
  - nextapp/src/lib/masterdata
  - nextapp/src/lib/access
  - nextapp/src/lib/eln
  - nextapp/src/lib/events
---

Code: `nextapp/src/components/settings/`, `nextapp/src/lib/settings/`, `nextapp/src/lib/masterdata/`, `nextapp/src/lib/openbis/fetchTypeDefinitions.ts`, `nextapp/src/lib/openbis/sendTypeFields.ts`, `nextapp/src/lib/openbis/sendTypeSettings.ts`, `nextapp/src/lib/openbis/vocabularies.ts`, `nextapp/src/lib/access/`, `nextapp/src/lib/openbis/access.ts`, `nextapp/src/lib/eln/`, `nextapp/src/lib/openbis/elnSettings.ts`, `nextapp/src/lib/events/`, `nextapp/src/lib/openbis/fetchEventLog.ts`

Administration has no area of its own ([decision 29](../decisions/0029-put-administration-into-the-settings.md)). Props and states of the components are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under _Settings_.

## Pages

`SETTINGS_GROUPS` in `nextapp/src/lib/settings/settingsPages.ts` lists every page once. The menu in the header (`SettingsMenu`), the navigation beside the pages (`SettingsNav`), and the overview (`SettingsOverview`) take their entries from it. On small screens, `SettingsLayout` replaces the navigation with a link to the list that the page belongs to, and from a list to the overview.

| Address                                                         | Component          | Content                                                                                      |
| --------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- |
| `/settings`                                                     | `SettingsOverview` | All pages with what they are for                                                             |
| `/settings/object-types`, `/collection-types`, `/dataset-types` | `EntityTypeList`   | All types of a kind; administrators can create one                                           |
| `/settings/object-types/<code>`, …                              | `EntityTypePage`   | Properties of a type, and the form they make                                                 |
| `/settings/object-types/<code>/edit`, …                         | `TypeFieldEditor`  | The same properties to change; other users than administrators get the type instead          |
| `/settings/property-types`                                      | `PropertyTypeList` | All property types, and how many types use each; administrators can create one               |
| `/settings/property-types/<code>`                               | `PropertyTypePage` | Settings of a property type, and the types that have it                                      |
| `/settings/vocabularies`                                        | `VocabularyList`   | All vocabularies, with the number of terms and property types; administrators can create one |
| `/settings/vocabularies/<code>`                                 | `VocabularyPage`   | Terms of a vocabulary, and the property types that have it                                   |
| `/settings/vocabularies/<code>/edit`                            | `TermEditor`       | The same terms to change; other users than administrators get the vocabulary instead         |
| `/settings/users`, `/settings/users/<user ID>`                  | `UserList`, `UserPage` | All users, and the groups and roles of one                                               |
| `/settings/groups`, `/settings/groups/<code>`                   | `GroupList`, `GroupPage` | All groups, and the members and roles of one                                           |
| `/settings/roles`                                               | `RoleList`         | Every role on the server                                                                     |
| `/settings/inventory`                                           | `InventorySpaces`  | Which spaces are in the inventory; only for administrators                                   |
| `/settings/log`                                                 | `EventLog`         | What was deleted for good or frozen; only for administrators                                 |
| `/settings/server`                                              | `ServerInfoPage`   | Versions and configuration of the server                                                     |

Pages with `isForAdministrators` are missing in all menus for other users (`useSettingsGroups`).

A new page needs an entry in `SETTINGS_GROUPS` and a route below `nextapp/src/app/(app)/(misc)/settings/`, whose layout adds the navigation.

## Types

`nextapp/src/lib/masterdata/` holds the domain functions: `getEntityTypes`, `getEntityType`, `getPropertyTypes`, `getPropertyType`, `getVocabularies`, and `getVocabulary`. `typeHref.ts` builds all addresses. The header of an entity links to its type.

- **A list is loaded completely** and filtered in the browser. With 750 property types and 100 object types, openBIS 7.1 answers in less than 0.1 s.
- **The filters are in the address,** so the way back from a type leads to the same rows. They replace the entry of the browser history instead of adding one.
- **The number of uses is counted from the types.** openBIS has no count, and the types of all kinds are loaded with one request each.
- **Entities are counted only on the page of a type.** The number contains only those the user can see.
- **Internal types** belong to openBIS or its ELN. openBIS 20.10 does not mark entity types, so there, a type is internal if openBIS itself has added one of its properties.
- **The preview is the real form** (`PropertyFormPreview`) in an edit mode that has nothing to save with.

## Creating, changing, and deleting types

Administrators do all of it in dialogs on the pages above: `NewEntityTypeDialog`, `NewPropertyTypeDialog`, `EntityTypeActions`, and `PropertyTypeActions`. `lib/masterdata/typeSettings.ts` holds the settings and their rules, `changeTypes.ts` the domain functions that the routes `/api/property-types` and `/api/types/<kind>` call. `GET /api/type-choices` loads what the forms offer, when one opens.

- **A new type starts without properties,** so its editor opens next. **A copy gets all properties of the original** in the same transaction; they are never internal, even if the original belongs to openBIS. A missing property type can be created from there, too; it stays even if the changes of the type are discarded.
- **The code is fixed after the creation,** and for property types also the vocabulary, the object type, and whether there can be several values. openBIS cannot change them.
- **Only some data types can follow another** (`getNextDataTypes`): text for all but arrays, `REAL` for `INTEGER`, and `DATE` for `TIMESTAMP`, whose values lose their time. openBIS itself accepts every change, also those that leave values nobody can read. Arrays stay arrays even as `VARCHAR`, so they are left out. A property with several values gets only types that can have them.
- **Only what nothing uses can be deleted.** openBIS refuses a property type that a type has, and a type with entities, also if these are in the trash. Neither goes to a trash, so the dialog asks first.
- **An object type with property types of its own stays.** openBIS would delete each property type that is limited to it, with the values other types have of it, even if the property type has become a text since then. The page of the type lists them, and NextLaBIS refuses the deletion until they are gone (`fetchLimitedPropertyTypes`).
- **Settings nobody here knows stay as they are,** such as a widget of another program.
- **Internal types are locked.** openBIS 7 refuses changes of its property types, and of the description of its types; their other settings can change. openBIS 20.10 protects only property types and lets an administrator delete a type the ELN needs, so the page of an internal type does not offer it.
- **openBIS checks the expression for the main file** only when a type is created, not when it changes.
- **openBIS 20.10 has no arrays, no JSON, and no several values.** It ignores `multiValue` without an error, so the form does not offer it there.

## Changing the properties of a type

Only an administrator of the server may do it (`getCanManageTypes`); openBIS checks it again. `lib/masterdata/fieldEditor.ts` holds the state of the editor as pure functions. Saving sends one `TypeFieldPatch` to `PATCH /api/types/<kind>/<code>`: the properties as they were, all properties in their new order, and the answers of the user.

- **The list is saved as a whole.** openBIS cannot change one assignment, only replace all (`ListUpdateActionSet`). What the editor does not offer, such as a script, is sent back as it was. Semantic annotations stay.
- **Nobody overwrites the change of somebody else.** openBIS has no version of a type, so `sendTypeFields` compares the stored properties with those the user started from.
- **Some changes need an answer first** (`TypeFieldQuestions`, asked by `TypeFieldQuestionsDialog`): a removed property with values, because openBIS deletes them together with their history, and a property that becomes mandatory while entities have no value of it. openBIS has not changed anything until then.
- **Only confirmed removals are forced.** They are an operation of their own before the new list, in the same transaction. If someone enters a value in the meantime, openBIS refuses and the user is asked again.
- **openBIS counts arrays itself.** No search finds entities with a value of an `ARRAY_*` property, so the question comes from the refusal of openBIS.
- **Entities in the trash lose their values silently.** openBIS neither asks nor can it count these values, so the question names how many entities of the type are in the trash (`countEntitiesInTrash`).
- **Internal properties can only change their place within their section.** openBIS 7 marks such an assignment; on 20.10 it is one of an internal property type that the user `system` added. An administrator can add properties of their own to the types of the ELN.
- **openBIS 7 refuses new mandatory properties in internal types,** also from an administrator, so the editor does not offer them (`canBeMandatory` in `internalTypes.ts`). One that is mandatory already can stay so or become optional. openBIS 20.10 has no such limit.
- **The dataset type `FILES` is read-only.** openBIS 7 stores the files of objects and collections in datasets of this type, which neither a search nor the object returns. openBIS accepts properties there, but nobody could see or fill them in, so the editor only removes those that exist.
- **"Unique" can change only without values.** openBIS 7.1 ignores the change of an existing assignment without an error, so the property is removed and added again, which would delete the values.
- **A new property gets a pattern before it becomes mandatory.** openBIS 7.1 fails if both come in one step without a value for the entities, so `sendTypeFields` sends the list twice in one transaction.
- **A value for all entities has limits.** It cannot reach a frozen entity, and for a unique property it can fill in only one.
- **Unique values and patterns exist from openBIS 7 on** (`getCanLimitValues`). openBIS checks a new pattern against the values that exist, and accepts patterns only for data types that are one plain text (`canHavePattern` in `patternHelp.ts`).
- **Ranges are only offered for `INTEGER` and `REAL`.** openBIS accepts them for every data type with patterns, but it compares text: no date, time, or link fits a range, and of texts only numbers do. Ranges have whole numbers only, and decimals of a value are ignored, so 10.9 is within `1-10`.
- **Lists of values are not offered for `TIMESTAMP`,** because openBIS compares the text of the time in its own time zone.
- **openBIS saves lists of values that nothing fits,** e.g. with semicolons instead of commas. `getPatternError` finds them, but leaves a limit alone that openBIS has already. A value cannot contain a comma or a quotation mark. Of a `REAL`, openBIS checks 5 as `5.0`, in patterns as well.
- **On 20.10, an OBJECT property cannot become mandatory with a value for the entities that exist.** The database refuses it, and the user is told to fill in the values first.
- **Without an openBIS server,** the change lasts until the server restarts (`lib/mocks/changedTypes.ts`).

## Vocabularies

`lib/masterdata/vocabulary.ts` holds the rules. Code, description, and the address of a term are changed in `VocabularyDialog` (`PATCH /api/vocabularies/<code>/settings`), the terms in an editor that sends one `TermPatch` to `PATCH /api/vocabularies/<code>`: the terms as they were, all terms in their new order, and the replacements for removed ones. `sendTerms` turns it into one transaction, and refuses it if somebody else has changed the terms.

- **A new vocabulary starts without terms,** so the editor opens next. Rows copied from a spreadsheet (code, label, and description) become terms when they are pasted into the code of a new one; names without a code get one. Rows of terms that are there already change them, empty cells change nothing, and the names of the columns are left out.
- **The form for a property type can create a missing vocabulary,** with its terms, because no editor opens there.
- **The address of a term** (`urlTemplate`) needs `${term}` where the code belongs. Only `http` and `https` become links.
- **A term that entities have needs a replacement.** openBIS refuses the removal without saying which term it is, so `sendTerms` counts the entities, and `ReplaceTermsDialog` asks. The replacement happens in the same transaction. Entities in the trash block it even then, and the user is told so.
- **Each new term and each move is an operation of its own.** If one operation contains several, openBIS 20.10 gives new terms the same place, and both versions mix up moves. `planTermMoves` finds the fewest moves.
- **Official is final.** Users without administration rights can only add unofficial terms. An administrator can approve them, and openBIS cannot take that back, so the column shows up only while something waits for approval.
- **Internal vocabularies accept new terms,** but openBIS refuses every change of their settings. Its own terms are locked: openBIS 7.1 would let an administrator remove them, although the ELN needs them.
- **A vocabulary with a property type cannot be deleted,** and there is no trash for it.

## Users, groups, and roles

`lib/access/` holds the rules and the domain functions; `changeAccess.ts` is called by `/api/users`, `/api/groups`, and `/api/roles`. Administrators of the server manage all of it. Who has access to a space is also on its [page](entity-views.md#access-to-a-space).

- **A user comes from the login service,** e.g. LDAP or the password file of openBIS. `NewUserDialog` therefore asks only for user IDs, and openBIS refuses all of them if the service does not know one. Name and email come from there, too; the API can change neither them nor a password.
- **Lists of users can be pasted,** e.g. for a course, also with a group for all of them. Who is in openBIS already only comes into the group. Everything is one transaction (`sendNewUsers`).
- **Without a role, a user cannot sign in,** so the page of a new user opens next and says so. The list of users has a filter for them; a role of a group counts (`filterUsers`).
- **Roles that lock a user out are not offered.** openBIS accepts *User* and *Power user* for the whole server, but then refuses the login (`getRoleChoices`). Such roles that exist are shown and can be removed.
- **A role is replaced, not changed,** because openBIS cannot change one. Both steps are one transaction, and `RoleTable` stays locked until it has the ID of the new role. If somebody else has removed the role in the meantime, it is not replaced: openBIS would not notice. Adding a second role for the same place offers to replace the first.
- **Changes of roles and members can be undone** in the notification (`useInstantChange`). Whoever changes an own role, or leaves a group, is asked first and gets no undo, because they could lose the right to it. A role of an own group counts as an own role (`isOwnRole`). The role of a data store is asked about, too: without it, files cannot be opened.
- **Long lists come in pages of 100 rows.** Each row of `RoleTable` has a field of its own, and hundreds of them make the page slow.
- **openBIS 20.10 removes all roles of a user who is deactivated.** Activating does not bring them back. openBIS 7 keeps them, but sessions that are open go on. The dialog names the one that applies (`losesRoles`).
- **Only a user who has created nothing can be deleted.** openBIS gives no reason, so `toAccessFailure` explains it and suggests deactivating.
- **Administrators cannot lock themselves out.** openBIS refuses to deactivate or delete the own account, and to remove the own role as administrator of the server. The account `system` belongs to openBIS and has no actions.
- **Only administrators find groups and roles in the menus.** Administrators of a space manage its roles on its page.
- **openBIS decides who sees what.** 20.10 shows groups and roles only to administrators, and 7 shows others only some users. The pages say so instead of showing empty lists (`HiddenAccessNotice`). A user ID can be typed in even if it is not in the list.

## Inventory

The openBIS ELN shows the spaces of the inventory apart from those of the lab notebook, and so does the [navigation tree](shell.md#navigation-tree). `lib/eln/inventory.ts` holds the rules, `elnSettings.ts` reads and writes the settings of the ELN, and `PATCH /api/inventory/<space>` changes the use of one space. [A new space](entity-views.md#creating-entities) can go into the inventory at once.

- **The settings are one JSON text** in the property `ELN_SETTINGS` of an object, `/ELN_SETTINGS/GENERAL_ELN_SETTINGS`, with two lists of codes: `inventorySpaces` and `inventorySpacesReadOnly`. NextLaBIS loads it just before it saves, and changes nothing but these lists. If it cannot read the JSON, it saves nothing.
- **A list that nobody saved stands for defaults,** which apply by the end of a code, such as `_METHODS`. They are gone once the list exists, so the first change writes all spaces into it that were in the inventory by default.
- **A group of the ELN has settings of its own,** e.g. in `LAB_ELN_SETTINGS` for all spaces whose code starts with `LAB_`. They are used if they have lists already, otherwise those of the server.
- **The spaces of the ELN stay where they are,** such as `METHODS` and `STORAGE`; the ELN does not let go of them either.
- **Moving a space gives nobody a role.** The lists count for roles only when the ELN registers a user, or when a new space is created: then the users of the other spaces on the same list get a role in it, *User* or, if it is read-only, *Observer*. For a space of a group, the group gets it, and `<GROUP>_ADMIN` becomes its administrator.
- **Creating the space, its roles, and its entry is one transaction.** The service of the ELN (`createSpace`) does the same in three steps, which is why NextLaBIS does not use it.
- **Deleting a space removes its entry,** or a new space with the same code would be in the inventory at once. If the user may not change the settings, the entry stays.

## Log

The log lists what was deleted for good or frozen: when, by whom, and why. `getEventLog` loads it from `searchEvents`. The filters, the order, and the page are in the address (`lib/events/eventLog.ts`), and openBIS finds the events.

- **Only an administrator of the server can read it.** openBIS refuses everyone else, so they get a page that says so.
- **New entries come late.** openBIS collects them with a task (`events-search-task`) that runs every 15 minutes by default.
- **The trash is not in it.** An entity appears only once it is deleted for good.
- **Moves are not in it, either,** although the API has the event type `MOVEMENT`. They are in the [history](entity-views.md#history) of the entity.
- **The code of a deleted object or collection is only in its content,** the JSON that openBIS keeps with its attributes, properties, and links. The page shows the code, but openBIS cannot search for it, only for the permId, the place, and the reason.
- **The details are sent with the list,** because openBIS cannot load a single event. Long values are cut off.
- **For a freeze, the reason is a list of its flags,** which the page turns into words.

## About this server

`getServerInfo` shows the versions and some of the configuration, for everyone. openBIS tells each user the same, but to an administrator it also sends its complete configuration with all passwords (`as-service-properties`). So `toOpenbisInfo` picks the values one by one, and nothing else may leave the server.
