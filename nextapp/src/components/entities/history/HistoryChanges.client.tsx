"use client";

import { Anchor, Text, VisuallyHidden } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import {
  linkedKey,
  type EntityHistory,
  type HistoryChange,
  type LinkedEntity,
  type ShownLinks,
} from "@/lib/history/model";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatPropertyValue } from "@/lib/properties/format/formatPropertyValue";
import type { RawPropertyValue } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { entityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import classes from "./HistoryChanges.module.css";
import { TextDiffView } from "./TextDiffView.client";

export interface HistoryChangesProps extends Pick<
  EntityHistory,
  "assignments" | "names"
> {
  changes: readonly HistoryChange[];
  /**
   * Leaves out that there was nothing before, for the registration.
   * @default false
   */
  onlyNew?: boolean;
}

type LinksChange = Extract<HistoryChange, { type: "links" }>;

const OPAQUE_TEXT = {
  formatting: "Only the formatting changed",
  spreadsheet: "Table changed",
};

const RELATION_LABELS: Record<
  Exclude<LinksChange["relation"], "content">,
  [one: string, more: string]
> = {
  parent: ["Parent", "Parents"],
  child: ["Child", "Children"],
  container: ["Container", "Containers"],
  component: ["Component", "Components"],
  dataset: ["Dataset", "Datasets"],
};

/** Such as `Parent` or `Objects`. */
function toRelationLabel(
  relation: LinksChange["relation"],
  { entities, count }: ShownLinks,
): string {
  if (relation !== "content")
    return RELATION_LABELS[relation][count === 1 ? 0 : 1];
  const kinds = new Set(entities.map(({ kind }) => kind));
  if (kinds.size > 1) return "Contents";
  return ENTITY_KIND_LABELS[entities[0].kind] + (count === 1 ? "" : "s");
}

/** An entity by its name. One the user cannot see has only its permId. */
function EntityLink({
  entity,
  names,
}: { entity: LinkedEntity } & Pick<EntityHistory, "names">) {
  const name = names[linkedKey(entity)];
  if (name === undefined) return entity.permId;
  return (
    <Anchor
      component={Link}
      href={entityHref(entity.kind, entity.permId)}
      inherit
    >
      {name}
    </Anchor>
  );
}

function EntityLinks({
  links: { entities, count },
  names,
}: { links: ShownLinks } & Pick<EntityHistory, "names">) {
  const rest = count - entities.length;
  return (
    <Text size="sm">
      {entities.map((entity, index) => (
        <Fragment key={linkedKey(entity)}>
          {index > 0 && ", "}
          <EntityLink entity={entity} names={names} />
        </Fragment>
      ))}
      {rest > 0 && `, and ${rest} more`}
    </Text>
  );
}

const nothing = (text: string) => (
  <Text span inherit c="dimmed" fs="italic">
    {text}
  </Text>
);

/** The old and the new value next to each other. */
function BeforeAfter({
  before,
  after,
  onlyNew,
}: {
  before: ReactNode;
  after: ReactNode;
  onlyNew: boolean;
}) {
  if (onlyNew) return <Text size="sm">{after ?? nothing("empty")}</Text>;
  return (
    <Text size="sm">
      {before === null ? (
        nothing("empty")
      ) : (
        <Text component="del" inherit c="dimmed" td="line-through">
          {before}
        </Text>
      )}
      <IconArrowRight size={14} className={classes.arrow} aria-hidden />
      <VisuallyHidden> changed to </VisuallyHidden>
      {after === null ? (
        nothing("empty")
      ) : (
        <Text span inherit fw={500}>
          {after}
        </Text>
      )}
    </Text>
  );
}

/**
 * What changed at once, one row for each property or relation: its name, and
 * next to it the old and the new value, or below it where there is no room.
 */
export function HistoryChanges({
  changes,
  assignments,
  names,
  onlyNew = false,
}: HistoryChangesProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const types = new Map(
    assignments.map(({ propertyType }) => [propertyType.code, propertyType]),
  );
  const labelOf = (code: string) => types.get(code)?.label ?? code;

  /** A value as its field shows it; `null` without one. */
  function renderValue(code: string, value: RawPropertyValue): ReactNode {
    if (isEmptyRawValue(value)) return null;
    const type = types.get(code);
    // A property the type does not have any more.
    if (!type) return Array.isArray(value) ? value.join(", ") : String(value);
    if (type.dataType !== "OBJECT")
      return formatPropertyValue(type, value, {
        locale,
        timeZone,
        objects: [],
      });
    return [value].flat(2).map((permId, index) => (
      <Fragment key={index}>
        {index > 0 && ", "}
        <EntityLink
          entity={{ kind: "OBJECT", permId: String(permId) }}
          names={names}
        />
      </Fragment>
    ));
  }

  const place = (entity: LinkedEntity | null) =>
    entity && <EntityLink entity={entity} names={names} />;

  function toRows(change: HistoryChange): [label: string, value: ReactNode][] {
    switch (change.type) {
      case "property":
        return [
          [
            labelOf(change.code),
            <BeforeAfter
              key="value"
              before={renderValue(change.code, change.before)}
              after={renderValue(change.code, change.after)}
              onlyNew={onlyNew}
            />,
          ],
        ];
      case "text":
        return [
          [
            labelOf(change.code),
            <TextDiffView key="text" diff={change.diff} />,
          ],
        ];
      case "opaque":
        return [
          [
            labelOf(change.code),
            <Text key="text" size="sm">
              {onlyNew ? "Table" : OPAQUE_TEXT[change.reason]}
            </Text>,
          ],
        ];
      case "move":
        return [
          [
            onlyNew ? "Registered in" : "Moved",
            <BeforeAfter
              key="places"
              before={place(change.from) ?? nothing("unknown place")}
              after={place(change.to) ?? nothing("unknown place")}
              onlyNew={onlyNew}
            />,
          ],
        ];
      case "links": {
        const { relation, added, removed } = change;
        const label = (links: ShownLinks) => toRelationLabel(relation, links);
        const rows: [string, ReactNode][] = [];
        if (added.count > 0)
          rows.push([
            onlyNew ? label(added) : `${label(added)} added`,
            <EntityLinks key="added" links={added} names={names} />,
          ]);
        if (removed.count > 0)
          rows.push([
            `${label(removed)} removed`,
            <EntityLinks key="removed" links={removed} names={names} />,
          ]);
        return rows;
      }
      case "comments": {
        const rows = change.added.map(({ text }): [string, ReactNode] => [
          "Comment",
          <Text key="text" size="sm" className={classes.comment}>
            {text}
          </Text>,
        ]);
        if (change.removedCount > 0)
          rows.push([
            "Comments",
            <Text key="removed" size="sm">
              {`${formatCount(change.removedCount, "comment")} removed`}
            </Text>,
          ]);
        return rows;
      }
    }
  }

  return (
    <div className={classes.root}>
      <dl className={classes.list}>
        {changes.flatMap(toRows).map(([label, value], index) => (
          <Fragment key={index}>
            <Text component="dt" size="sm">
              {label}
            </Text>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}
