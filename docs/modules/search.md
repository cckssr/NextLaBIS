---
title: Search
description: How the quick search and the search page find entities of every kind, and the rules for searches in openBIS.
sidebar:
  order: 11
covers:
  - nextapp/src/lib/search
  - nextapp/src/components/search
---

Code: `nextapp/src/lib/search/`, `nextapp/src/components/shell/search/`, `nextapp/src/components/search/`, `nextapp/src/lib/openbis/searchAllKinds.ts`, `nextapp/src/lib/openbis/fetchSearchPage.ts`, `nextapp/src/lib/openbis/fetchSearchOptions.ts`, `nextapp/src/lib/openbis/searchFilterCriteria.ts`, `nextapp/src/lib/openbis/advancedCriteria.ts`

| File or component | Role |
| --- | --- |
| `QuickSearch` | Window with the text field, the results, and the recent searches |
| `SearchHitLink` | One result: name, code, type, place, and why it was found |
| `useSearch` | Searches while the user types, and drops outdated answers |
| `SearchPage` | The page `/search`: text field, kinds, and results |
| `searchEntities.ts` | Domain function of the window, called by `GET /api/search?q=`; the swap point between mock data and openBIS |
| `getSearchPage.ts` | The same for the search page |
| `searchQuery.ts` | What the page looks for, read from its address and written to it |
| `searchWords.ts` | The words of a text |
| `searchRelations.ts` | Which kinds have parents, children, or an object to filter by |
| `searchFilters.ts` | The filters there are, what their values mean, and their text |
| `advanced/queryTree.ts` | The advanced search as a tree of conditions and groups |
| `advanced/queryText.ts` | The tree as text for the address, and back |
| `advanced/resolveQuery.ts` | Which comparisons a field has, and what is wrong with a search |
| `advanced/editQuery.ts`, `advanced/comparisons.ts` | Changes to the tree in the form, and the names of the comparisons |
| `advanced/help.ts`, `advanced/examples.ts` | What the form explains, and its examples, both tested |
| `searchTips.ts` | What the help says: the fields that are searched, and examples; a test checks that they work |
| `searchHits.ts` | Order of the results, and the value that explains a result |
| `searchRequests.ts` | The request of the browser |
| `recentSearches.ts` | The recent searches in the browser |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell/Search* and *Search*.

## The window

- **"Search" in the header opens it, and so does Ctrl+K or Cmd+K,** on every page and also while typing in a field. The rich text editor keeps the shortcut for its links. On phones the window covers the screen.
- **Results are links.** They open in a new tab, and a page with unsaved changes can ask before it is left (see [App shell](shell.md)).
- **Enter opens the first result,** the arrow keys lead to the others.
- **Enter before the results are there is remembered.** A scanner types a code and Enter at once. The result then opens only if it is the only one or has exactly this code, because the user has not seen the others.
- **The browser remembers the last five texts** that led to a result, for each user ([decision 19](../decisions/0019-key-local-drafts-by-server-and-user.md)). The window can clear them.

- **It says where it looks** before anything is typed.
- **Below the results, a link leads to all of them** on the search page. On the page of a space, project, or collection, a second one searches only in there.

## The search page

- **The address holds the whole search,** e.g. `/search?q=cdse&kind=dataset&sort=code`. So the back button returns to the results, and a search can be sent to others as a link. `searchHref` leaves out what is not set, `parseSearchQuery` ignores what makes no sense.
- **It searches on Enter,** not while typing, because each search costs the server more than that of the window.
- **A change while results are loading adds to the one before.** `SearchPage` keeps what is wanted until the server has answered. A filter also takes along a text that was typed but not searched for.
- **One kind at a time,** with the number of results of every kind. Without a choice, the first kind with results is shown. An empty search has no kind, because the page could not show which one decides about the filters.
- **The newest results come first.** openBIS has no order by relevance for these searches. They can be sorted by code, type, and date.
- **Other properties can be shown as columns,** besides those that are searched (`columns` in the address).
- **"Found in" names the value** with the words, unless another column shows them.

## Ways to a search

- **The icon beside "Search" in the header** leads straight to the form for an advanced search. Phones have no room for it.
- **"Advanced" beside the field of the window** (on phones only its icon) does the same at any time, and takes along what was typed. Tab leads to it from the field.
- **"Search in this space"** (or project, or collection) in the menu of its page lists what is in it, ready for a text.
- **A tag in the header of an entity** leads to all entities of this kind that have it.
- `searchInHref` and `searchTagHref` in `searchQuery.ts` make these links; others can use them, too.

## Filters

- **Every filter has to match,** together with the text or without one. So a kind that lacks one of the filters has no results and is not shown, e.g. collections with a filter for the parent, or spaces with a tag. Changing the kind keeps all filters.
- **The data type of a property decides how it is filtered**, so nobody has to choose an operator:

| Data type | Filter |
| --- | --- |
| `INTEGER`, `REAL` | From and to, both included, each optional |
| `DATE`, `TIMESTAMP` | The same with days |
| `CONTROLLEDVOCABULARY` | Terms, one of which has to match |
| `BOOLEAN` | Yes or no |
| `VARCHAR`, `MULTILINE_VARCHAR`, `HYPERLINK`, `XML`, `JSON` | Any part of the text |
| `OBJECT` | Any part of the code of the linked object, or its permId |
| `MATERIAL`, `ARRAY_*` | None, because openBIS does not search them |

- **Properties need a type.** With several types, only the properties that all of them have can be filtered. Another kind of entities has other types, so no other kind is offered then.
- **Other filters are the space, project, and collection an entity is in, tags, and who created or changed an entity and when.** The three places are filters of their own, so each has a short list, and it is clear what was chosen. With a space set, the project filter offers only its projects, and the collection filter only what is in the chosen space and project (`narrowPlaces`).
- **Parents, children, and the object of a dataset can be filtered, too:** by their type, code or name, and properties. One and the same parent has to match all filters for the parent. There is only this one level.
- **A filter can be turned around** (*Exclude*). Then it finds everything else, also what has no value for the property. Spaces, projects, and filters for parents, children, or the object of a dataset do not have this, because openBIS cannot search for it. So spaces and projects have no results with an excluded filter.
- **Places and persons are loaded when their filter is opened** (`getFilterChoices`), as there can be thousands of collections. The page itself loads only the names of those that are chosen, so it opens as fast with 5000 collections as with a few.
- **A range that ends before it starts is refused,** as nothing can be in it.
- **Days are those of the user.** The address names their time zone (`tz`), so a link finds the same for everybody.
- **A property that is filtered is also a column.** Linked objects are not, because the results have only their permId.
- **In the address**, a filter is e.g. `type=A,B`, `project=<permId>`, `created=2024-01-01..`, or `p.<code>=2..8`. `parent.`, `child.`, or `object.` in front of `type`, `text`, or `p.<code>` is about a relative, and a `!` in front of the value excludes it (`tag=!a,b`). A text that itself starts with `!` or `=` has a `=` in front. The page leaves out a filter that does not fit, and says so.

## The advanced search

The text and the filters cannot say "or". An advanced search replaces both with **conditions in groups**. `SearchQuery.where` has it as text, `null` stands for the simple search.

- **One tree is behind everything.** The address, the mock data, and openBIS all read the tree of `queryTree.ts`, so they cannot differ in what a search means.
- **A condition is a field, a comparison, and values.** The data type decides which comparisons there are (`operatorsOf`):

| Field | Comparisons |
| --- | --- |
| Texts, name, any field | contains, is exactly, starts with, ends with, has the word, matches a pattern with `*` and `?` |
| Code | The same without "has the word" |
| Numbers | is, `<`, `<=`, `>`, `>=`, between |
| Days | The same, the last n days, weeks, months, or years, and this day, week, month, or year |
| Types, places, tags, persons, vocabularies, yes or no | is one of |
| Linked objects | Code or permId: contains, is exactly |

- **Properties need no type.** A condition finds the entities of every type that has the property.
- **Properties, the name, and the collection can be empty,** the others not, because openBIS has no search for e.g. entities without a tag.
- **"Not" finds everything else,** also what has no value.
- **A group matches if all, any, or none of its items do.** Groups can be in groups (`MAX_DEPTH`).
- **A group can be about a relative:** a parent, a child, the collection, or the object of a dataset. One and the same parent has to match all of it. A group for the parent in a group for the parent is about grandparents; one without conditions asks whether there is a parent.
- **A relative cannot be in "none of these",** because openBIS would find the opposite.
- **A mistake stops the search.** Without the wrong condition, it would find something else than what was asked for. The page names the mistake.
- **"Me" stands for the user who searches** (`@me`), and relative days for those of the reader, so a link stays right.
- **It is for one kind** and counts only that.

The form (`components/search/advanced/`):

- **"Simple" and "Advanced" switch between the two forms** at the top of the page. The filters and the text become conditions. The way back is open only as long as text and filters can say the same (`convertQuery.ts`): nothing is dropped silently.
- **It searches with the button or Enter,** not after each change, because half a condition finds nothing. Only then it names what is missing, beside each condition.
- **Help is where it is needed.** The question mark in the first line explains groups and patterns, with examples that fill the form; a pattern has its own. The list of comparisons explains those whose name leaves something open (`advanced/help.ts`).
- **All properties can be chosen without a type.** Those of the types in the same group come first. The form loads the list after it is shown (`getKindProperties`).
- **The search is below the form as a sentence,** with brackets, so that wrong groups are easy to see. It also says that "not" finds what is empty.
- **A condition or group can be switched off** to compare the results with and without it. It stays in the address.
- **A list can be pasted into "is exactly",** e.g. codes from a spreadsheet.

In the address, the search is readable text, e.g. `/search?where=type is QD and (p.SIZE between 2 and 6 or p.NOTES is empty)`:

| Text | Meaning |
| --- | --- |
| `a and b`, `a or b`, `not (…)` | Groups; `and` binds closer than `or` |
| `is`, `in (A, B)`, `contains`, `starts`, `ends`, `word`, `like`, `<=`, `between 2 and 6` | Comparisons; `is not`, or `not` in front of the others, turns them around |
| `last 30 day`, `this week`, `is empty` | Comparisons without a fixed value |
| `off (…)` | Kept in the form, but not searched |
| `any`, `code`, `name`, `p.<code>`, or the name of a filter | Fields |
| `parent (…)`, `child (…)`, `object (…)`, `collection (…)` | Groups about a relative |
| `"…"` | A value with spaces or signs, with a `\` in front of `"` and `\` |

What openBIS compares in its own way:

- **"Is exactly" and patterns depend on upper and lower case,** the others do not. Codes are always in upper case, so there it does not matter.
- **"Has the word" also finds other forms of an English word,** e.g. "calibrations" for "calibration".
- **Only a condition is negated, never a group.** For "none of A and B", `advancedCriteria.ts` searches for "not A" and "not B", since openBIS ignores the sign on a group.
- **Each condition costs time,** on openBIS 7 up to 1 s for "any field" with 20,000 objects. So there are at most 20 (`MAX_CONDITIONS`), with 100 values in all of them.

## What is found

- **Every word has to match,** in any order, and each one can be in another value of the entity.
- **What is in quotes has to be there exactly so,** with its signs, in one value: `"quantum dot"`. A text with formatting can have more between two words than it shows, e.g. where bold text starts, and is not found then. The labels of vocabulary terms are not found in quotes either, because openBIS searches them only by words.
- **Any part of a word is enough.** Only for a single word, the window finds just the start of a word, except in codes and names. The search page has no such limit.
- **There is no search for similar words.** openBIS has none, and guessed results are hard to tell from real ones.
- **Codes, names, permIds, identifiers, and all properties are searched,** for spaces and projects only the codes and identifiers. The search page also searches types, and so does the window for several words. Neither searches tags or files.
- **An exact code or permId comes first,** then matches in the code or the name, then those in other values. Within these groups, the order of openBIS stays.
- **A result says why it was found** if its name, code, type, and place do not.
- **Users find only what they may see.** openBIS filters the results with the rights of the session, including their number and the values that explain a match.

## How openBIS is searched

The window needs an answer while the user types, the page all results. So `searchAllKinds` combines several searches that run at the same time:

- **The full-text search** (`searchGlobally`), only for a single word without quotes. It covers all properties and sorts by relevance. It finds only the start of words, and neither spaces nor projects. Searching it for any part of a word takes seconds instead of a fraction of one. With several words it is of no use: it keeps only entities that all words fit equally well, and none for words like "of".
- **For several words or a text in quotes, the first results of the search page.**
- **One search per kind** finds parts of codes and names, and the spaces and projects.
- **One for the exact code of an object,** which can be older than many objects with a similar code.

`fetchSearchPage` searches each kind on its own, because only these searches can be counted, sorted, and read page by page. Each word can be in the identifier, a property, the type, or the permId, for objects and datasets also in the place. It takes openBIS 7 about 0.5 s per word with 15,000 objects, and 20.10 less than 0.1 s; `npm run time-openbis-search` [measures it](openbis.md#tests-against-a-real-server).

## Rules for every search

- **Each criterion of an OR is in a search of its own.** Five criteria for properties side by side kept openBIS 7 busy for more than 25 s.

- **The text of a user is only ever a value of a criterion.** openBIS passes it to the database as a parameter. Fields to sort by, property codes, and the names of criteria come from lists in the code or from the types of the server, never from a request.
- **The length and the number of words are limited** (`searchWords.ts`), because each word costs time on the server. Window and page say when they leave out words.
- **Dates are sent as instants, never as text.** When openBIS reads several dates from text at the same time, it can mix them up: about one in 200 pages failed or had wrong numbers, on 7.1.0 and 20.10.13. It compares a `DATE` with the day in the time zone of the server, so `instantOfDay` picks a time that is on the same day almost everywhere.
- **Only a plain search can be negated.** openBIS ignores `negated`, without an error, for spaces and projects, and if the search has another one of its kind or one for parents or children in it. So several excluded choices are several negated searches. A negated criterion inside a search for parents finds objects with *any* parent that does not match, not those without a parent that does.
- **openBIS continues a search after the browser has given up.** So the field waits for a pause in typing.
