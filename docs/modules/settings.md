---
title: Settings
description: Pages for the types of the server, how administrators change them, where all administration belongs, and how to add a page.
sidebar:
  order: 9
covers:
  - nextapp/src/components/settings
  - nextapp/src/lib/settings
  - nextapp/src/lib/masterdata
---

Code: `nextapp/src/components/settings/`, `nextapp/src/lib/settings/`, `nextapp/src/lib/masterdata/`, `nextapp/src/lib/openbis/fetchTypeDefinitions.ts`, `nextapp/src/lib/openbis/sendTypeFields.ts`, `nextapp/src/lib/openbis/sendTypeSettings.ts`, `nextapp/src/lib/openbis/vocabularies.ts`, `nextapp/src/lib/openbis/typeGroups.ts`

Administration has no area of its own ([decision 29](../decisions/0029-put-administration-into-the-settings.md)). Props and states of the components are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under _Settings_.

## Pages

`SETTINGS_GROUPS` in `nextapp/src/lib/settings/settingsPages.ts` lists every page once. The menu in the header (`SettingsMenu`), the navigation beside the pages (`SettingsNav`), and the overview (`SettingsOverview`) take their entries from it. On small screens, `SettingsLayout` replaces the navigation with a link to the overview.

| Address                                                         | Component          | Content                                                                                      |
| --------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- |
| `/settings`                                                     | `SettingsOverview` | All pages with what they are for                                                             |
| `/settings/object-types`, `/collection-types`, `/dataset-types` | `EntityTypeList`   | All types of a kind; administrators can create one                                           |
| `/settings/object-types/<code>`, …                              | `EntityTypePage`   | Properties of a type, and the form they make                                                 |
| `/settings/object-types/<code>/edit`, …                         | `TypeFieldEditor`  | The same properties to change; other users than administrators get the type instead          |
| `/settings/object-types/groups`                                 | `TypeGroupList`    | Groups of object types, only on openBIS 7; administrators can change them                    |
| `/settings/property-types`                                      | `PropertyTypeList` | All property types, and how many types use each; administrators can create one               |
| `/settings/property-types/<code>`                               | `PropertyTypePage` | Settings of a property type, and the types that have it                                      |
| `/settings/vocabularies`                                        | `VocabularyList`   | All vocabularies, with the number of terms and property types; administrators can create one |
| `/settings/vocabularies/<code>`                                 | `VocabularyPage`   | Terms of a vocabulary, and the property types that have it                                   |
| `/settings/vocabularies/<code>/edit`                            | `TermEditor`       | The same terms to change; other users than administrators get the vocabulary instead         |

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

## Type groups

openBIS 7 can put object types into groups; other types have none, nor does openBIS 20.10 (`typeGroups` in `ServerCapabilities`). The button *Type groups* above the list of object types opens their page, and the list can show the types of one group. `lib/masterdata/typeGroups.ts` holds the rules, `changeTypeGroups.ts` the domain functions behind `/api/type-groups` and `/api/types/object-types/<code>/groups`.

- **A type can be in several groups.** An administrator changes this in the group, or on the page of the type, where it is saved at once and can be undone.
- **Only the differences are sent,** so types that somebody else has added in the meantime stay.
- **Code and types change in one transaction.** The new code comes last, because the other operations name the old one.
- **NextLaBIS looks for a taken code itself.** On a new code that exists, openBIS complains about a space.
- **Codes are saved in upper case.** openBIS 7.1 stores a code in lower case as it is, but looks for it in upper case, so nobody can change or delete such a group. The page shows it without actions.
- **Deleting a group keeps its types,** and deleting a type takes it out of its groups.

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
