---
title: Settings
description: Pages for the types of the server, where all administration belongs, and how to add a page.
sidebar:
  order: 9
covers:
  - nextapp/src/components/settings
  - nextapp/src/lib/settings
  - nextapp/src/lib/masterdata
---

Code: `nextapp/src/components/settings/`, `nextapp/src/lib/settings/`, `nextapp/src/lib/masterdata/`, `nextapp/src/lib/openbis/fetchTypeDefinitions.ts`

Administration has no area of its own ([decision 29](../decisions/0029-put-administration-into-the-settings.md)). Props and states of the components are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Settings*.

## Pages

`SETTINGS_GROUPS` in `nextapp/src/lib/settings/settingsPages.ts` lists every page once. The menu in the header (`SettingsMenu`), the navigation beside the pages (`SettingsNav`), and the overview (`SettingsOverview`) take their entries from it. On small screens, `SettingsLayout` replaces the navigation with a link to the overview.

| Address | Component | Content |
| --- | --- | --- |
| `/settings` | `SettingsOverview` | All pages with what they are for |
| `/settings/object-types`, `/collection-types`, `/dataset-types` | `EntityTypeList` | All types of a kind |
| `/settings/object-types/<code>`, … | `EntityTypePage` | Properties of a type, and the form they make |
| `/settings/property-types` | `PropertyTypeList` | All property types, and how many types use each |
| `/settings/property-types/<code>` | `PropertyTypePage` | Settings of a property type, and the types that have it |

A new page needs an entry in `SETTINGS_GROUPS` and a route below `nextapp/src/app/(app)/(misc)/settings/`, whose layout adds the navigation.

## Types

`nextapp/src/lib/masterdata/` holds the domain functions: `getEntityTypes`, `getEntityType`, `getPropertyTypes`, and `getPropertyType`. `typeHref.ts` builds all addresses. The header of an entity links to its type.

- **A list is loaded completely** and filtered in the browser. With 750 property types and 100 object types, openBIS 7.1 answers in less than 0.1 s.
- **The filters are in the address,** so the way back from a type leads to the same rows. They replace the entry of the browser history instead of adding one.
- **The number of uses is counted from the types.** openBIS has no count, and the types of all kinds are loaded with one request each.
- **Entities are counted only on the page of a type.** The number contains only those the user can see.
- **Internal types** belong to openBIS or its ELN. openBIS 20.10 does not mark them, so the filter for them is missing there for entity types.
- **The preview is the real form** (`PropertyFormPreview`) in an edit mode that has nothing to save with.
