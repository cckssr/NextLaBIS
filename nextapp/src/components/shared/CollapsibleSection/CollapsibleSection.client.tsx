"use client";

import {
  Group,
  Stack,
  Title,
  UnstyledButton,
  useMantineTheme,
  type TitleOrder,
  type TitleProps,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import classes from "./CollapsibleSection.module.css";
import { announceSectionToggle, onReveal } from "./sectionEvents";

export interface CollapsibleSectionProps {
  /** Id of the heading, which names the section; unique on the page. */
  id: string;
  title: ReactNode;
  /** Level of the heading. */
  order: TitleOrder;
  size: TitleProps["size"];
  /** Space between the heading and the content. */
  gap?: "xs" | "sm" | "md";
  /** Next to the heading; stay visible in a collapsed section. */
  actions?: ReactNode;
  /**
   * Without it there is only a heading, e.g. if there is nothing to collapse.
   * @default true
   */
  collapsible?: boolean;
  /** Collapsed at first on small screens; open on all others. */
  collapsedOnPhone?: boolean;
  children?: ReactNode;
}

/**
 * Part of a page whose heading opens and closes it. Open at first.
 *
 * The content stays mounted while it is collapsed, so a form keeps its input
 * and its unsaved changes are still saved. `revealInSections` opens the
 * sections around an element, e.g. before focusing a field.
 */
export function CollapsibleSection({
  id,
  title,
  order,
  size,
  gap = "md",
  actions,
  collapsible = true,
  collapsedOnPhone = false,
  children,
}: CollapsibleSectionProps) {
  const theme = useMantineTheme();
  const isPhone = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);
  // `null` until the user has opened or closed it.
  const [choice, setChoice] = useState<boolean | null>(null);
  const opened = !collapsible || (choice ?? !(collapsedOnPhone && isPhone));
  const contentId = `${id}-content`;
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return onReveal(rootRef.current, () => {
      // Not only the state: whoever asked goes on before the next render.
      if (contentRef.current) contentRef.current.hidden = false;
      setChoice(true);
    });
  }, []);

  useEffect(announceSectionToggle, [opened]);

  return (
    <Stack
      ref={rootRef}
      component="section"
      gap={gap}
      aria-labelledby={id}
      // Before the browser runs the code, CSS decides what a phone shows.
      data-collapsed-on-phone={
        (collapsible && collapsedOnPhone && choice === null) || undefined
      }
      className={classes.root}
    >
      {/* Heading that opens and closes the section, with actions on the right. */}
      <Group justify="space-between" gap="sm" mih={actions ? 36 : undefined}>
        <Title order={order} size={size} id={id}>
          {collapsible ? (
            <UnstyledButton
              className={classes.toggle}
              aria-expanded={opened}
              aria-controls={contentId}
              onClick={() => setChoice(!opened)}
            >
              {title}
              <IconChevronDown
                size={18}
                stroke={1.5}
                aria-hidden
                className={classes.chevron}
              />
            </UnstyledButton>
          ) : (
            title
          )}
        </Title>
        {actions}
      </Group>
      {/* Stays on the page when closed, so its input is kept. */}
      <div
        ref={contentRef}
        id={contentId}
        className={classes.content}
        data-section-content
        hidden={!opened}
      >
        {children}
      </div>
    </Stack>
  );
}
