---
title: "28. Upload files in parts through NextLaBIS"
description: The browser sends files in parts of 8 MiB to NextLaBIS, which passes each part on to openBIS at once.
date: 2027-01-01
status: accepted
sidebar:
  order: 28
---

## Context

Files can have many gigabytes. Both file servers of openBIS take them in parts, but the address of every request contains the session token, which must not reach the browser ([decision 18](0018-reuse-one-server-session-per-user.md)). Node.js ends a request that takes longer than five minutes, web servers limit the size of a request, and AFS takes 10 MiB at most.

## Decision

- The browser sends a file in parts of 8 MiB to NextLaBIS. Each part is a request of its own, and NextLaBIS passes it on before it answers. It keeps at most one part per request in memory, and writes nothing to its disk.
- The parts of one file are sent one after the other, and three files at the same time.
- openBIS is asked before the upload whether it would accept a dataset.
- Files of objects and collections get a temporary name until they are complete. None is overwritten.

## Alternatives

- **The browser sends files directly to openBIS**, as in the ELN. It is faster, but gives the token to the browser, and needs a server configuration that allows it.
- **One request for a whole file**, passed on while it arrives. It ends after five minutes, needs a web server without a limit, and starts again from zero after a lost connection.
- **Parts of less than 1 MiB**, the limit of nginx without a setting. No server would need a change, but a file would take eight times as many requests.

## Consequences

- A web server in front of NextLaBIS must accept requests of 8 MiB. nginx needs `client_max_body_size`.
- The progress is real, a lost part is sent again, and the upload can be cancelled.
- An upload does not continue after the user has left the page, and the page asks first. What has arrived for a dataset is removed with the session. A temporary file of an object or a collection is removed if the user cancels or leaves the page inside the app, but stays, hidden, if the browser crashes.
