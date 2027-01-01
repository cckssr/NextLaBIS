import { Divider, Stack } from "@mantine/core";
import { Fragment, type ReactNode } from "react";

import {
  ENTITY_SECTION_TITLES,
  ENTITY_SECTIONS,
  type EntitySectionId,
  type EntitySectionIdOf,
} from "@/lib/entities/entitySections";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import classes from "./EntityPageLayout.module.css";
import { EntityPageNav, type EntityPageNavItem } from "./EntityPageNav.client";
import { EntitySection } from "./EntitySection.server";

export interface EntityPageSection {
  content: ReactNode;
  /** Heading, if the usual one would promise more than the list holds. */
  title?: string;
  /** Number of entries, for sections that are a list. */
  count?: number;
  /** The content can be filled in edit mode, so it is there when empty, too. */
  editable?: boolean;
  /** The content is there when empty, too, e.g. an area to drop files. */
  shownEmpty?: boolean;
  /** Shown when `count` is 0, if it says more than the heading does. */
  emptyText?: string;
  /** Shown instead of the content when it could not be loaded. */
  error?: string;
  /** Next to the heading, e.g. a link that creates an entry. */
  actions?: ReactNode;
  /** Headings within the content that the page navigation lists too. */
  headings?: EntityPageNavItem["children"];
}

export interface EntityPageLayoutProps<K extends OpenbisEntityKind> {
  kind: K;
  breadcrumbs: ReactNode;
  header: ReactNode;
  /** An `EntityStickyHeader`, shown once the header has scrolled away. */
  stickyHeader?: ReactNode;
  identification?: ReactNode;
  /**
   * Sections by id, in any order; `ENTITY_SECTIONS` decides where they
   * appear. A section that does not apply to this entity is left out.
   */
  sections: Partial<Record<EntitySectionIdOf<K>, EntityPageSection>>;
}

/**
 * Frame of every entity page: breadcrumbs, header, identification,
 * sections in the order of the entity kind, and links to them. The links stand
 * next to the sections where the page is wide enough, and are left out if there
 * is only one.
 */
export function EntityPageLayout<K extends OpenbisEntityKind>({
  kind,
  breadcrumbs,
  header,
  stickyHeader,
  identification,
  sections,
}: EntityPageLayoutProps<K>) {
  const byId: Partial<Record<EntitySectionId, EntityPageSection>> = sections;
  const present = ENTITY_SECTIONS[kind].flatMap((id: EntitySectionId) => {
    const section = byId[id];
    return section
      ? [{ id, title: section.title ?? ENTITY_SECTION_TITLES[id], section }]
      : [];
  });
  const navItems = present.map(({ id, title, section }) => ({
    id,
    title,
    count: section.error ? undefined : section.count,
    children: section.headings,
  }));
  const linkCount = navItems.reduce(
    (sum, item) => sum + 1 + (item.children?.length ?? 0),
    0,
  );

  return (
    <Stack className={classes.page}>
      {/* Where the entity is. */}
      {breadcrumbs}
      {/* Kind, name, state, actions, code, type, and tags; scrolls away. */}
      {header}
      {/* Name and Edit again, once the header has scrolled away. */}
      {stickyHeader}
      {/* Identifier, permId, who registered and modified it. */}
      {identification}
      {present.length > 0 && <Divider />}
      <div className={classes.root}>
        <div className={classes.columns}>
          {/* Properties, relations, datasets, files: what the entity kind has. */}
          <Stack gap="lg" className={classes.sections}>
            {present.map(({ id, title, section }, index) => (
              <Fragment key={id}>
                {index > 0 && <Divider />}
                <EntitySection
                  id={id}
                  title={title}
                  count={section.count}
                  shownEmpty={section.editable || section.shownEmpty}
                  emptyText={section.emptyText}
                  error={section.error}
                  actions={section.actions}
                >
                  {section.content}
                </EntitySection>
              </Fragment>
            ))}
          </Stack>
          {/* "On this page": links to the sections, on wide pages only. */}
          {linkCount > 1 && (
            <div className={classes.nav}>
              <EntityPageNav items={navItems} />
            </div>
          )}
        </div>
      </div>
    </Stack>
  );
}
