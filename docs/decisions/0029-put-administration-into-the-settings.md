---
title: "29. Put administration into the settings"
description: There is no separate area for administrators; the settings show everybody the data model, and administrators can change it there.
date: 2027-01-01
status: accepted
sidebar:
  order: 29
---

## Context

openBIS has a separate application for administrators: types, vocabularies, users, roles, and logs. NextLaBIS replaces it. Most of its pages are also useful for people who cannot change anything, e.g. to find out which field to use.

## Decision

- **Everything is in the settings,** in groups: personal, data model, and server. The button in the header opens a menu of these pages. There is no button or page only for administrators.
- **Every user can read the types.** openBIS allows it. What only an administrator can do is shown only to them.
- **What belongs to one entity stays on its page,** such as the roles in a space.
- **Pages that say nothing to other users are left out for them,** such as the settings of the ELN.

## Alternatives

- **A button "Admin" in the header** for administrators splits the same information into two places, and links to a type would lead other users nowhere.
- **A double click on the button for the overview** cannot be discovered and does not work on touch screens. The overview is the first entry of the menu instead.

## Consequences

- Personal settings and those of the whole server are next to each other. The name of the group says what a change affects.
- The server checks the rights of each change, because the pages are open to all.
