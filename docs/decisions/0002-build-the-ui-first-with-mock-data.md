---
title: "2. Build the UI first, with mock data"
description: Phase 1 has no API calls; one function per entity is the later swap point.
date: 2026-01-05
status: accepted
sidebar:
  order: 2
---

## Context

Designing the API layer before the UI gives slow feedback, and the API shape would then dictate the views.

## Decision

Phase 1 contains no openBIS calls, no authentication and no API routes. All data comes from mock providers. A page gets its data only through an async function `get<Entity>Overview`, and Phase 2 replaces what is inside that function.

## Consequences

- Views can be built, reviewed and tested without an openBIS server.
- Component props are the contract between UI and API. They need to match what openBIS can deliver, so model and mocks follow the V3 API.
- Assumptions about server behaviour stay unconfirmed until Phase 2. Codecs therefore accept every form the API documentation allows.
- Errors, loading times and permissions show up late.
