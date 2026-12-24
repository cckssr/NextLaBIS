---
title: "18. Reuse one server session per user"
description: One openBIS session per user is reused; rights to create come from role assignments.
date: 2026-12-24
status: accepted
sidebar:
  order: 18
---

## Context

By default openBIS allows five sessions per user and ends a session after twelve hours without use. A login per request would use them up. `getRights` says what a user may do with an existing entity, but not whether they may create something in a space or project.

## Decision

- The NextLaBIS server keeps one openBIS session per user and reuses it for all requests. The session token never reaches the browser.
- Whether a user may create something is derived from their role assignments, with the levels instance, space and project.

## Consequences

- An expired session is a normal case: the user logs in again, unsaved changes stay as a local draft.
- The rights shown in the UI are a hint. The server decides, and its refusal is handled as a permission error.
