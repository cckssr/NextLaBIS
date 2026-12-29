"use client";

import { Anchor, Text } from "@mantine/core";
import Link from "next/link";
import { Fragment } from "react";

import {
  linkedKey,
  type EntityHistory,
  type LinkedEntity,
  type ShownLinks,
} from "@/lib/history/model";
import { entityHref } from "@/lib/utils/entityHref";

/** An entity by its name. One the user cannot see has only its permId. */
export function EntityLink({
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

export interface EntityLinksProps extends Pick<EntityHistory, "names"> {
  links: ShownLinks;
  /** Before the links in a small line, such as `Added since`. */
  label?: string;
}

/** Entities next to each other; of many only the first, and how many more. */
export function EntityLinks({
  links: { entities, count },
  names,
  label,
}: EntityLinksProps) {
  const rest = count - entities.length;
  return (
    <Text size={label ? "xs" : "sm"} c={label && "dimmed"}>
      {label && `${label}: `}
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
