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

- The NextLaBIS server keeps one openBIS session per user and reuses it for all requests. The openBIS session token never reaches the browser, not even in a cookie. This differs from the ELN-LIMS UI, which keeps the token itself in a cookie.
- Whether a user may create something is derived from their role assignments, with the levels instance, space and project. This point is replaced by [decision 25](0025-ask-openbis-for-the-right-to-create.md).

## Consequences

- How the browser is linked to the session on the NextLaBIS server, and how the token is stored there, is not part of this decision. It is an open question in [#53](https://github.com/cckssr/NextLaBIS/issues/53).
- An expired session is a normal case: the user logs in again, unsaved changes stay as a local draft.
- The rights shown in the UI are a hint. The server decides, and its refusal is handled as a permission error.
