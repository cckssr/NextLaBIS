"use client";

import { Divider } from "@mantine/core";
import { Fragment, type ReactNode } from "react";

import {
  propertySectionId,
  type PropertySection,
} from "@/lib/properties/form/formSections";
import type { PropertyAssignment } from "@/lib/properties/model";
import { CollapsibleSection } from "@/components/shared/CollapsibleSection/CollapsibleSection.client";

export interface PropertySectionsProps {
  /** From `groupBySection`. */
  sections: readonly PropertySection[];
  /** The fields of one section, e.g. a `PropertyFieldGrid`. */
  renderFields: (assignments: PropertyAssignment[]) => ReactNode;
  /**
   * Gives the headings ids that links can use (`propertySectionId`). Unique
   * per page.
   */
  anchorPrefix?: string;
  /** Starts the ids of the headings without `anchorPrefix`. */
  idPrefix: string;
}

/** Properties with the same section; those without one have no heading. */
function PropertyGroup({
  title,
  headingId,
  children,
}: {
  title: string | null;
  headingId: string;
  children: ReactNode;
}) {
  if (title === null) return <section>{children}</section>;
  return (
    <CollapsibleSection
      id={headingId}
      title={title}
      order={3}
      size="h4"
      gap="sm"
    >
      {children}
    </CollapsibleSection>
  );
}

/**
 * The sections of the properties of an entity, separated by lines. Their
 * headings open and close them.
 */
export function PropertySections({
  sections,
  renderFields,
  anchorPrefix,
  idPrefix,
}: PropertySectionsProps) {
  return sections.map(({ title, assignments }, index) => {
    const headingId =
      anchorPrefix !== undefined && title !== null
        ? propertySectionId(anchorPrefix, title)
        : `${idPrefix}-section-${index}`;
    return (
      <Fragment key={title ?? ""}>
        {index > 0 && <Divider />}
        <PropertyGroup title={title} headingId={headingId}>
          {renderFields(assignments)}
        </PropertyGroup>
      </Fragment>
    );
  });
}
