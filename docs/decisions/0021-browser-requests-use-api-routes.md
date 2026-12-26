---
title: "21. Browser requests use API routes"
description: Client Components read and write through routes under /app/api, not through server functions.
date: 2026-12-25
status: accepted
sidebar:
  order: 21
---

## Context

Pages load their data on the server. Some requests start in the browser instead: a level of the navigation tree, its filter, the search for an object, and saving. Next.js offers two ways for them: routes under `/app/api/*` and server functions (`"use server"`). Phase 1 has no API routes ([decision 2](0002-build-the-ui-first-with-mock-data.md)), so the navigation tree was built with server functions.

## Decision

From Phase 2 on, every request that starts in the browser goes through a route under `/app/api/*`, for reading and for writing. A route is thin: it checks the session and the input, and calls the domain function in `nextapp/src/lib/`. Pages still call the domain functions directly.

## Alternatives

- **Server functions for everything** need no routes and keep the types. Next.js runs them one after the other, so several open levels of the tree would wait for each other.
- **Routes for reading, server functions for writing** fits both, because saving is a single request. It means two mechanisms with their own handling of sessions and errors.

## Consequences

- There is one place to check the session and to [classify errors](0017-classify-server-errors.md) for all requests of the browser.
- Reads can run in parallel, and an outdated search can be cancelled.
- JSON has no dates and no `bigint`. Routes and their callers have to convert both.
- The server functions of the navigation tree are replaced when it is connected to openBIS. Its components stay, because they get the functions that load data as props.
