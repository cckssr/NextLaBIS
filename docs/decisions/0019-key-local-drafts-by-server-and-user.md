---
title: "19. Key local drafts by server, user and entity"
description: A draft belongs to one server, one user and one entity.
date: 2026-12-24
status: accepted
sidebar:
  order: 19
---

## Context

Unsaved changes are kept in the browser. Several people can share a browser, and test and production servers can use the same permIds. The API returns no id of the installation.

## Decision

The key of a draft consists of the base URL of the server, the registration date of its user `system`, the user id and the permId of the entity. The registration date tells two installations behind the same URL apart, for example after a reset of a test server.

## Consequences

- Drafts of another user or server are never offered.
- When the URL of a server changes, existing drafts are no longer found.
