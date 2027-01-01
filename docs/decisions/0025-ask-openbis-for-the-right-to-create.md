---
title: "25. Ask openBIS for the right to create"
description: getRights with the identifier of an entity that does not exist says whether the user may create it.
date: 2026-12-28
status: accepted
sidebar:
  order: 25
---

## Context

[Decision 18](0018-reuse-one-server-session-per-user.md) derives the right to create something from the role assignments, because `getRights` seemed to know only existing entities. Tests on 7.1.0 and 20.10.13.1 show that it also takes the identifier of an entity that does not exist, e.g. `/LAB/PROJECT/NEW`, and then answers with `CREATE` or nothing. The roles needed for creating differ between the two versions and can be changed on each server.

## Decision

Whether a user may create an entity in a place is asked with `getRights`, for an identifier in that place that nobody uses. This replaces the second point of decision 18; the rest of it stays.

## Alternatives

- **Role assignments** need a copy of the rules of openBIS for each version, and miss what an administrator has changed.
- **Offering every place** and showing the refusal of openBIS is simple, but the user learns it only after filling in the form.

## Consequences

- One request answers for many places, so the form can offer only those where the user can create something.
- `getRights` does not know what is frozen, so this is checked in addition.
- It fails if one of the places does not exist. Only places the user can see are asked for.
