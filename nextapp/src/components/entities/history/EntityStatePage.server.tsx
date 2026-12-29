import { Divider, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

import type { EntityStateOverview } from "@/lib/history/model";
import { formatCount } from "@/lib/utils/pluralize";
import { StateHeader } from "./StateHeader.client";
import { StateProperties } from "./StateProperties.client";
import { StateRelations } from "./StateRelations.client";

export interface EntityStatePageProps {
  state: EntityStateOverview;
  breadcrumbs: ReactNode;
}

function toSummary({
  newerTime,
  assignments,
  differences,
}: EntityStateOverview) {
  if (newerTime === null) return "Nothing has changed since.";
  const count = Object.keys(differences).length;
  if (assignments.length === 0) return "";
  if (count === 0) return "All properties have the same values today.";
  return `${formatCount(count, "property", "properties")} ${count === 1 ? "is" : "are"} different today.`;
}

/**
 * Page with what openBIS had stored of an entity at a moment in the past, e.g.
 * of a sample when it was measured, compared with today.
 */
export function EntityStatePage({ state, breadcrumbs }: EntityStatePageProps) {
  const { assignments, computed, properties, links, names } = state;
  const known = new Set(assignments.map((a) => a.propertyType.code));
  const former = Object.entries(properties).filter(
    ([code]) => !known.has(code),
  );
  return (
    <Stack gap="md">
      {/* Where the entity is today. */}
      {breadcrumbs}
      {/* Which moment, and the ones next to it. */}
      <StateHeader {...state} />
      {/* What the values mean, and how much is different. */}
      <Text size="sm">
        {`What was entered in openBIS by then, even if something else was already true in the lab. ${toSummary(state)}`}
      </Text>
      <Divider />
      {assignments.length > 0 && (
        <>
          <StateProperties state={state} />
          {/* What the fields leave out. */}
          {(former.length > 0 || computed.length > 0) && (
            <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
              {[
                ...former.map(
                  ([code, value]) =>
                    `${code}, which the type no longer has, was ${String(value)}.`,
                ),
                computed.length > 0 &&
                  `openBIS keeps no old values of computed properties: ${computed.join(", ")}.`,
              ]
                .filter(Boolean)
                .join(" ")}
            </Text>
          )}
          <Divider />
        </>
      )}
      {/* Its place, parents, datasets, and so on. */}
      <StateRelations links={links} names={names} />
      <Text size="xs" c="dimmed">
        Linked entities open as they are today. Those you cannot see are left
        out.
      </Text>
    </Stack>
  );
}
