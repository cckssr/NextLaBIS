---
title: "23. Keep browser sessions in memory"
description: The NextLaBIS server remembers signed-in browsers in memory, behind an interface.
date: 2026-12-26
status: proposed
sidebar:
  order: 23
---

## Context

The openBIS token must stay on the NextLaBIS server ([decision 18](0018-reuse-one-server-session-per-user.md)), so the server has to remember which browser belongs to which token. NextLaBIS has no database of its own.

## Decision

- The browser gets a cookie with a random id: not readable by scripts, `SameSite=Lax`, `Secure` with https, and dropped when the browser is closed.
- The server keeps the id, the user, and the openBIS token in its memory, behind the interface `SessionStore`. A browser that was not used for twelve hours is forgotten.

## Alternatives

- **An encrypted cookie that contains the token** survives a restart, but the token then leaves the server, and signing out cannot make a copied cookie invalid.
- **A database or Redis** survives a restart and works with several servers. It is one more service to run, and it stores tokens that give full access to the accounts, so it needs protection of its own.

## Consequences

- After a restart of the NextLaBIS server everyone signs in again. Their openBIS sessions end by themselves after a time without use.
- NextLaBIS runs as a single server process. Several of them need a shared store.
