"use client";

import { Divider, Skeleton, UnstyledButton } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import { navigationLabel, type NavigationNode } from "@/lib/navigation/model";
import { entityHref } from "@/lib/utils/entityHref";
import classes from "./NavigationRecent.module.css";

/** Enough to go back and forth between a few pages. */
const MAX_SHOWN = 5;

export interface NavigationRecentProps {
  /** The last opened first. `undefined` while loading. */
  nodes: NavigationNode[] | undefined;
  /** Rows to keep free while loading, so that nothing moves afterwards. */
  expectedCount: number;
  opened: boolean;
  onOpenedChange: (opened: boolean) => void;
  /** Called when the page of an entity is opened. */
  onOpenPage?: () => void;
}

/**
 * The pages opened last, above the tree. Shows five at most, and nothing
 * without any.
 *
 * Client Component: can be closed.
 */
export function NavigationRecent({
  nodes,
  expectedCount,
  opened,
  onOpenedChange,
  onOpenPage,
}: NavigationRecentProps) {
  if ((nodes?.length ?? expectedCount) === 0) return null;
  return (
    <section className={classes.root} aria-label="Recently opened">
      {/* Title, closes and opens the section. */}
      <UnstyledButton
        className={classes.title}
        aria-expanded={opened}
        onClick={() => onOpenedChange(!opened)}
      >
        <IconChevronRight
          size={14}
          className={classes.chevron}
          data-open={opened || undefined}
          aria-hidden
        />
        <Divider label="Recently opened" labelPosition="left" flex={1} />
      </UnstyledButton>
      {/* Links to the pages, or their free space. */}
      {opened && (
        <ul className={classes.list}>
          {nodes
            ? nodes.slice(0, MAX_SHOWN).map((node) => {
                const Icon = ENTITY_KIND_ICONS[node.kind];
                const label = navigationLabel(node);
                return (
                  <li key={`${node.kind}:${node.permId}`}>
                    <UnstyledButton
                      component={Link}
                      href={entityHref(node.kind, node.permId)}
                      className={classes.link}
                      title={
                        label === node.code ? label : `${label} (${node.code})`
                      }
                      onClick={onOpenPage}
                    >
                      <Icon size={14} className={classes.icon} aria-hidden />
                      <span className={classes.label}>{label}</span>
                    </UnstyledButton>
                  </li>
                );
              })
            : Array.from(
                { length: Math.min(expectedCount, MAX_SHOWN) },
                (_, index) => (
                  <li key={index} className={classes.link} aria-hidden>
                    <Skeleton height={10} width="60%" />
                  </li>
                ),
              )}
        </ul>
      )}
    </section>
  );
}
