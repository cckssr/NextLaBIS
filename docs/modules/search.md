---
title: Search
description: How the quick search finds entities of every kind, and the rules for searches in openBIS.
sidebar:
  order: 11
covers:
  - nextapp/src/lib/search
---

Code: `nextapp/src/lib/search/`, `nextapp/src/components/shell/search/`, `nextapp/src/lib/openbis/searchAllKinds.ts`

| File or component | Role |
| --- | --- |
| `QuickSearch` | Window with the text field, the results, and the recent searches |
| `SearchHitLink` | One result: name, code, type, place, and why it was found |
| `useSearch` | Searches while the user types, and drops outdated answers |
| `searchEntities.ts` | Domain function, called by `GET /api/search?q=`; the swap point between mock data and openBIS |
| `searchWords.ts` | The words of a text |
| `searchHits.ts` | Order of the results, and the value that explains a result |
| `searchRequests.ts` | The request of the browser |
| `recentSearches.ts` | The recent searches in the browser |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell/Search*.

## The window

- **"Search" in the header opens it, and so does Ctrl+K or Cmd+K,** on every page and also while typing in a field. The rich text editor keeps the shortcut for its links. On phones the window covers the screen.
- **Results are links.** They open in a new tab, and a page with unsaved changes can ask before it is left (see [App shell](shell.md)).
- **Enter opens the first result,** the arrow keys lead to the others.
- **Enter before the results are there is remembered.** A scanner types a code and Enter at once. The result then opens only if it is the only one or has exactly this code, because the user has not seen the others.
- **The browser remembers the last five texts** that led to a result, for each user ([decision 19](../decisions/0019-key-local-drafts-by-server-and-user.md)). The window can clear them.

## What is found

- **Every word has to match,** in any order, and each one can be in another value of the entity.
- **The start of a word is enough.** In codes and names, any part of it is.
- **There is no search for similar words.** openBIS has none, and guessed results are hard to tell from real ones.
- **Codes, names, permIds, identifiers, and all properties are searched,** for spaces and projects only the codes and identifiers.
- **An exact code or permId comes first,** then matches in the code or the name, then those in other values. Within these groups, the order of openBIS stays.
- **A result says why it was found** if its name, code, type, and place do not.
- **Users find only what they may see.** openBIS filters the results with the rights of the session, including their number and the values that explain a match.

## How openBIS is searched

`searchAllKinds` combines several searches that run at the same time:

- **The full-text search** (`searchGlobally`) covers all properties and sorts by relevance. It finds only the start of words, and neither spaces nor projects. Searching it for any part of a word takes seconds instead of a fraction of one.
- **One search per kind** finds parts of codes and names, and the spaces and projects.
- **One for the exact code of an object,** which can be older than many objects with a similar code.

## Rules for every search

- **The text of a user is only ever a value of a criterion.** openBIS passes it to the database as a parameter. Fields to sort by, property codes, and the names of criteria come from lists in the code or from the types of the server, never from a request.
- **The length and the number of words are limited** (`searchWords.ts`), because each word costs time on the server.
- **openBIS continues a search after the browser has given up.** So the field waits for a pause in typing.
