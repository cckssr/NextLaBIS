---
title: "17. Classify server errors into six categories"
description: Errors are recognised by their text, because the API gives no usable code.
date: 2026-12-24
status: accepted
sidebar:
  order: 17
---

## Context

The API answers every error with HTTP status 200 and error code 0. Besides the text there is only the name of the Java exception, which is the same for almost all errors; just an invalid session has its own. The texts are stable enough to recognise the kind of error, sometimes also the property. Some failures are not reported as errors: a login with a wrong password and an entity without access just return nothing.

## Decision

The API adapter puts every error into one of six categories by patterns in its text and, for sessions, by the exception: validation, permission, not found, conflict, session, server. An unknown text is a server error.

## Consequences

- Components react to the category, never to the text of the server.
- Validation errors that name a property are shown at its field, others above the form.
- The patterns have tests with recorded texts of both supported versions, because a release can change them.
- Texts of the server can contain internal details. They are logged on the server and not shown for permission, session and server errors.
