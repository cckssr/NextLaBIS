"use client";

import { Highlight, Text, UnstyledButton, VisuallyHidden } from "@mantine/core";
import Link from "next/link";
import type { MouseEventHandler } from "react";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { SearchHit } from "@/lib/search/model";
import { entityHref } from "@/lib/utils/entityHref";
import classes from "./QuickSearch.module.css";

const KIND_LABEL: Record<OpenbisEntityKind, string> = {
  SPACE: "Space",
  PROJECT: "Project",
  COLLECTION: "Collection",
  OBJECT: "Object",
  DATASET: "Dataset",
};

export interface SearchHitLinkProps {
  hit: SearchHit;
  /** What was searched for, set in bold. */
  words: string[];
  /** Enter in the search field opens this one. */
  isNext?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

/**
 * One result of the search, a link to the entity: its name, what and where it
 * is, and in which value it was found if that is not obvious.
 *
 * Client Component: `onClick`.
 */
export function SearchHitLink({
  hit,
  words,
  isNext = false,
  onClick,
}: SearchHitLinkProps) {
  const { kind, permId, code, name, typeCode, place, match } = hit;
  const Icon = ENTITY_KIND_ICONS[kind];
  const details = [name !== null && code, typeCode, place].filter(Boolean);
  const highlight = {
    highlight: words,
    highlightStyles: { background: "none", color: "inherit", fontWeight: 700 },
    truncate: true,
  };
  return (
    <UnstyledButton
      component={Link}
      href={entityHref(kind, permId)}
      // The results change with every word that is typed.
      prefetch={false}
      className={classes.hit}
      mod={{ next: isNext }}
      onClick={onClick}
    >
      <Icon size={18} stroke={1.5} className={classes.icon} aria-hidden />
      <div className={classes.text}>
        {/* Kind, for screen readers, and name. */}
        <VisuallyHidden>{KIND_LABEL[kind]} </VisuallyHidden>
        <Highlight {...highlight} size="sm">
          {name ?? code}
        </Highlight>
        {/* Code, type, and place. */}
        {details.length > 0 && (
          <Highlight {...highlight} size="xs" c="dimmed">
            {details.join(" · ")}
          </Highlight>
        )}
        {/* The value with the words. */}
        {match === "elsewhere" ? (
          <Text size="xs" c="dimmed" fs="italic">
            Found in something linked to it, or in the name of a user
          </Text>
        ) : (
          match && (
            <Highlight {...highlight} size="xs">
              {`${match.label}: ${match.text}`}
            </Highlight>
          )
        )}
      </div>
    </UnstyledButton>
  );
}
