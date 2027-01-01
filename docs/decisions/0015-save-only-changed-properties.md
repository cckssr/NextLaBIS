---
title: "15. Save only changed properties and compare before saving"
description: Saving sends the changed properties only and checks them against the current state first.
date: 2026-12-24
status: accepted
sidebar:
  order: 15
---

## Context

openBIS has no optimistic locking: the last write wins without a warning. The official UI sends all properties of an entity when it saves, on 20.10 and on 7. The modification date alone is a poor sign of a conflict, because it also changes when something unrelated changes. The transaction API exists only on 7, needs a secret server key and a PostgreSQL setting that the official image does not set.

## Decision

- Saving sends only the properties the user changed.
- Before saving, the entity is loaded again. If its modification date changed, the properties the user changed are compared with their current values. Only a difference there is a conflict, and the user decides what to do with it.

## Consequences

- Changes to other properties of the same entity are kept.
- A short time between loading and writing remains in which a change can be lost. This is accepted.
- A save in the official UI can still overwrite changes made in NextLaBIS, because it sends all properties.
