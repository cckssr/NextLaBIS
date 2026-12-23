---
title: Epics
description: All epics by phase, with their scope and links to the issue and the feature list.
---

An epic covers one section of the [feature list](ui-feature-list.md). The issue of the epic contains its features as sub-issues and shows the progress. The phase corresponds to the GitHub milestone of the epic; a single feature can belong to a different phase. The process is described in [Issues and planning](workflows/issues-and-planning.md).

| Phase | Scope | Epics | Progress |
| --- | --- | --- | --- |
| [Phase 1: visual-first](#phase-1-visual-first) | UI components, mock data, Storybook | 6 | [Milestone 1](https://github.com/cckssr/NextLaBIS/milestone/1) |
| [Phase 2: API integration](#phase-2-api-integration) | openBIS API, authentication, real data | 16 | [Milestone 2](https://github.com/cckssr/NextLaBIS/milestone/2) |
| [Phase 3: advanced features](#phase-3-advanced-features) | Advanced ELN and LIMS features | 17 | [Milestone 3](https://github.com/cckssr/NextLaBIS/milestone/3) |

## Phase 1: visual-first

| Epic | Scope | Issue |
| --- | --- | --- |
| [2. Navigation and layout](ui-feature-list.md#2-navigation--layout) | Main navigation, tree browser, responsive layout | [#62](https://github.com/cckssr/NextLaBIS/issues/62) |
| [3. Entity management](ui-feature-list.md#3-entity-management---core-entities) | Spaces, projects, collections, objects and datasets: list, view, create, edit, delete | [#63](https://github.com/cckssr/NextLaBIS/issues/63) |
| [5. Property system](ui-feature-list.md#5-property-system) | Property types, assignments, one field per data type | [#65](https://github.com/cckssr/NextLaBIS/issues/65) |
| [26. Forms and input validation](ui-feature-list.md#26-forms--input-validation) | View, edit and create mode, validation, conflicts, dialogs | [#86](https://github.com/cckssr/NextLaBIS/issues/86) |
| [35. Theming and accessibility](ui-feature-list.md#35-theming--accessibility) | Light and dark mode, keyboard, screen readers, contrast | [#95](https://github.com/cckssr/NextLaBIS/issues/95) |
| [36. Identifiers and codes](ui-feature-list.md#36-identifier--code-management) | PermIds, generated codes, identifier display and navigation | [#96](https://github.com/cckssr/NextLaBIS/issues/96) |

## Phase 2: API integration

| Epic | Scope | Issue |
| --- | --- | --- |
| [1. Authentication and session management](ui-feature-list.md#1-authentication--session-management) | Login, session lifetime, personal access tokens | [#53](https://github.com/cckssr/NextLaBIS/issues/53) |
| [4. File management](ui-feature-list.md#4-file-management) | Browsing, download, upload and preview of dataset files | [#64](https://github.com/cckssr/NextLaBIS/issues/64) |
| [6. Type management](ui-feature-list.md#6-type-management) | Object, collection and dataset types, type groups, vocabularies | [#66](https://github.com/cckssr/NextLaBIS/issues/66) |
| [7. User and access management](ui-feature-list.md#7-user--access-management) | Users, authorization groups, role assignments | [#67](https://github.com/cckssr/NextLaBIS/issues/67) |
| [8. Search and discovery](ui-feature-list.md#8-search--discovery) | Global search, advanced search with criteria, search domain services | [#68](https://github.com/cckssr/NextLaBIS/issues/68) |
| [9. Data grids and tables](ui-feature-list.md#9-data-grids--tables) | Columns, filtering, sorting, pagination, saved grid settings | [#69](https://github.com/cckssr/NextLaBIS/issues/69) |
| [10. Import and export](ui-feature-list.md#10-import--export) | Excel and CSV import, general and hierarchical export, RO-Crate | [#70](https://github.com/cckssr/NextLaBIS/issues/70) |
| [11. Trash and deletion](ui-feature-list.md#11-trash--deletion-management) | Restore, permanent deletion, dependent entities | [#71](https://github.com/cckssr/NextLaBIS/issues/71) |
| [12. History and audit](ui-feature-list.md#12-history--audit) | Property and relationship history, deletion, freezing and event logs | [#72](https://github.com/cckssr/NextLaBIS/issues/72) |
| [13. Plugins and scripting](ui-feature-list.md#13-plugins--scripting) | Dynamic properties, entity validation, custom, reporting and processing services | [#73](https://github.com/cckssr/NextLaBIS/issues/73) |
| [14. Query system](ui-feature-list.md#14-query-system) | Saved SQL queries with parameters, results as table | [#74](https://github.com/cckssr/NextLaBIS/issues/74) |
| [15. Storage management (LIMS)](ui-feature-list.md#15-storage-management-lims) | Storage units, grid layout, positions of objects, labels | [#75](https://github.com/cckssr/NextLaBIS/issues/75) |
| [16. ELN-specific features](ui-feature-list.md#16-eln-specific-features) | Lab notebook, templates, sketches, free-form tables, barcodes | [#76](https://github.com/cckssr/NextLaBIS/issues/76) |
| [28. Settings and preferences](ui-feature-list.md#28-settings--preferences) | User preferences, instance settings, web app settings | [#88](https://github.com/cckssr/NextLaBIS/issues/88) |
| [32. Move operations](ui-feature-list.md#32-move-operations) | Moving objects, collections and projects, bulk moves | [#92](https://github.com/cckssr/NextLaBIS/issues/92) |
| [38. Object kind modification tracking](ui-feature-list.md#38-object-kind-modification-tracking) | Last modification per entity kind, for cache invalidation | [#98](https://github.com/cckssr/NextLaBIS/issues/98) |

## Phase 3: advanced features

| Epic | Scope | Issue |
| --- | --- | --- |
| [17. Product ordering (LIMS)](ui-feature-list.md#17-product-ordering-lims) | Product catalog, orders, order tracking | [#77](https://github.com/cckssr/NextLaBIS/issues/77) |
| [18. Jupyter notebook integration](ui-feature-list.md#18-jupyter-notebook-integration) | Launching notebooks, templates, links to datasets | [#78](https://github.com/cckssr/NextLaBIS/issues/78) |
| [19. Imaging and visualization](ui-feature-list.md#19-imaging--visualization) | Image gallery, plates and wells, charts | [#79](https://github.com/cckssr/NextLaBIS/issues/79) |
| [20. Dropbox monitoring](ui-feature-list.md#20-dropbox-monitoring) | Status, logs and errors of data import directories | [#80](https://github.com/cckssr/NextLaBIS/issues/80) |
| [21. Archiving management](ui-feature-list.md#21-archiving-management) | Archive and unarchive requests, queue, bulk operations | [#81](https://github.com/cckssr/NextLaBIS/issues/81) |
| [22. Semantic annotations](ui-feature-list.md#22-semantic-annotations) | Ontology annotations on types and property assignments | [#82](https://github.com/cckssr/NextLaBIS/issues/82) |
| [23. Tags](ui-feature-list.md#23-tags--metaprojects) | Creating, assigning, browsing and searching tags | [#83](https://github.com/cckssr/NextLaBIS/issues/83) |
| [24. Asynchronous operations](ui-feature-list.md#24-operation-execution-async) | Execution, status, results and history of batch operations | [#84](https://github.com/cckssr/NextLaBIS/issues/84) |
| [25. Server administration](ui-feature-list.md#25-server-administration) | Server information, external data management systems, data stores | [#85](https://github.com/cckssr/NextLaBIS/issues/85) |
| [27. Notifications and feedback](ui-feature-list.md#27-notifications--feedback) | Toasts, progress, error details | [#87](https://github.com/cckssr/NextLaBIS/issues/87) |
| [29. Plugin-specific features](ui-feature-list.md#29-plugin-specific-features) | XLS import, imaging, Nanonis, dataset uploader, file search, openBIS sync | [#89](https://github.com/cckssr/NextLaBIS/issues/89) |
| [30. External data and integration](ui-feature-list.md#30-external-data--integration) | Linked datasets, Git (obis), research collections, publication | [#90](https://github.com/cckssr/NextLaBIS/issues/90) |
| [31. Chat and AI assistant](ui-feature-list.md#31-chat--ai-assistant) | Contextual help and guidance in the UI | [#91](https://github.com/cckssr/NextLaBIS/issues/91) |
| [33. Hierarchy visualization](ui-feature-list.md#33-hierarchy-visualization) | Parent-child tree with filter and depth control | [#93](https://github.com/cckssr/NextLaBIS/issues/93) |
| [34. Print functionality](ui-feature-list.md#34-print-functionality) | Entity details, lists, labels, barcodes | [#94](https://github.com/cckssr/NextLaBIS/issues/94) |
| [37. Attachments (legacy)](ui-feature-list.md#37-attachment-management-legacy) | Files attached directly to projects, collections and objects | [#97](https://github.com/cckssr/NextLaBIS/issues/97) |
| [39. Advanced features](ui-feature-list.md#39-advanced-features) | Collaborative rich text editor, quick visualizations | [#99](https://github.com/cckssr/NextLaBIS/issues/99) |
