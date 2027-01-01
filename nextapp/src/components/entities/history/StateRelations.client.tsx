"use client";

import { Text, Title, Stack } from "@mantine/core";
import { Fragment } from "react";

import type {
  EntityStateOverview,
  ShownLinks,
  StateLinks,
} from "@/lib/history/model";
import { EntityLinks } from "./EntityLinks.client";
import classes from "./HistoryChanges.module.css";
import { toRelationLabel } from "./relationLabels";

export type StateRelationsProps = Pick<EntityStateOverview, "links" | "names">;

/** Such as `Parents (3)`. */
function toLabel({ relation, then, addedSince }: StateLinks): string {
  if (relation === "place") return "Located in";
  // Without any at that time, those of today tell the kind.
  if (then.count === 0) {
    const { entities } = addedSince;
    return toRelationLabel(relation, { entities, count: 2 });
  }
  const label = toRelationLabel(relation, then);
  return then.count > 1 ? `${label} (${then.count})` : label;
}

/**
 * Where an entity was at an earlier time, and what it was linked to, with what
 * is different today. The links lead to the pages of today.
 */
export function StateRelations({ links, names }: StateRelationsProps) {
  return (
    <Stack gap="sm" component="section" aria-label="Relations">
      <Title order={2} size="h3">
        Relations
      </Title>
      <div className={classes.root}>
        <dl className={classes.list}>
          {links.map((link) => {
            const { relation, then, addedSince, removedSince } = link;
            const isPlace = relation === "place";
            const later: [text: string, ShownLinks][] = isPlace
              ? [["Today", addedSince]]
              : [
                  ["Added since", addedSince],
                  ["Removed since", removedSince],
                ];
            return (
              <Fragment key={relation}>
                <Text component="dt" size="sm">
                  {toLabel(link)}
                </Text>
                <dd>
                  {/* What it was linked to. */}
                  {then.count > 0 ? (
                    <EntityLinks links={then} names={names} />
                  ) : (
                    <Text size="sm" c="dimmed" fs="italic">
                      {isPlace ? "unknown place" : "none"}
                    </Text>
                  )}
                  {/* What is different today. */}
                  {later.map(
                    ([label, changed]) =>
                      changed.count > 0 && (
                        <EntityLinks
                          key={label}
                          links={changed}
                          names={names}
                          label={label}
                        />
                      ),
                  )}
                </dd>
              </Fragment>
            );
          })}
        </dl>
      </div>
    </Stack>
  );
}
