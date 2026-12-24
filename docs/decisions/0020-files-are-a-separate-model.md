---
title: "20. Files are a separate model"
description: Files in AFS and in datasets are read through one file model.
date: 2026-12-24
status: accepted
sidebar:
  order: 20
---

## Context

openBIS 7 stores files directly on objects and collections (AFS). They do not appear in a search for datasets. On 20.10 files exist only in datasets on a data store server (DSS); datasets are on both versions.

## Decision

Files have their own model (`OpenbisFile`) and are not presented as datasets. On openBIS 7 they are read from AFS and DSS, on 20.10 only from DSS datasets.

## Consequences

- A page that lists the data of an object combines two sources on openBIS 7.
- Uploading to AFS is offered only if the server has the capability `afs`.
