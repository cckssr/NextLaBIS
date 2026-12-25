"use client";

import { ActionIcon, Group, Text, Tooltip } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconArrowUp } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { OpenbisEntity } from "../../../lib/model/OpenBISModel";
import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import classes from "./EntityStickyHeader.module.css";

export interface EntityStickyHeaderProps {
  entity: Pick<OpenbisEntity, "kind" | "code">;
  /** As in `EntityHeader`; without a name, the code is shown. */
  name?: string | null;
  /** E.g. a small button that starts editing. */
  actions?: ReactNode;
}

/**
 * Slim header with the name of the entity, its actions, and a way back to the
 * top. Appears once the user has scrolled past the point where it is placed,
 * i.e. after the `EntityHeader`, and takes no space there.
 */
export function EntityStickyHeader({
  entity,
  name,
  actions,
}: EntityStickyHeaderProps) {
  const Icon = ENTITY_KIND_ICONS[entity.kind];
  const reduceMotion = useReducedMotion();
  const markRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mark = markRef.current;
    if (!mark) return;
    // The mark scrolls away below the app header, where this one sticks.
    const top = parseFloat(getComputedStyle(mark).scrollMarginTop) || 0;
    const observer = new IntersectionObserver(
      (entries) => {
        // Several can arrive at once; only the last one is still true.
        const { isIntersecting, boundingClientRect } =
          entries[entries.length - 1];
        setVisible(!isIntersecting && boundingClientRect.top <= top);
      },
      { rootMargin: `-${top}px 0px 0px 0px` },
    );
    observer.observe(mark);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Invisible: once it has scrolled away, the header appears. */}
      <div ref={markRef} className={classes.mark} />
      <div className={classes.root}>
        {visible && (
          <Group
            className={classes.bar}
            gap="xs"
            wrap="nowrap"
            data-testid="entity-sticky-header"
          >
            {/* Which entity this is. */}
            <Icon size={18} stroke={1.5} aria-hidden className={classes.icon} />
            <Text size="sm" fw={500} truncate flex={1}>
              {name ?? entity.code}
            </Text>
            {/* Edit button, passed by the page. */}
            {actions}
            <Tooltip label="Back to top" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="md"
                aria-label="Back to top"
                onClick={() =>
                  window.scrollTo({
                    top: 0,
                    behavior: reduceMotion ? "auto" : "smooth",
                  })
                }
              >
                <IconArrowUp size={18} aria-hidden />
              </ActionIcon>
            </Tooltip>
          </Group>
        )}
      </div>
    </>
  );
}
