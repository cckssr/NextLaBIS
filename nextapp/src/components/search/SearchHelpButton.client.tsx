"use client";

import { ActionIcon, Box, Popover, Tooltip } from "@mantine/core";
import { IconHelpCircle } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

export interface SearchHelpButtonProps {
  /** What the help is about. */
  label: string;
  /** The help. A click on a link in it closes it. */
  children: ReactNode;
  width?: number;
}

/** A question mark that opens a help text. */
export function SearchHelpButton({
  label,
  children,
  width = 340,
}: SearchHelpButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover
      opened={isOpen}
      onChange={setIsOpen}
      position="bottom-end"
      width={width}
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Tooltip label={label} withArrow disabled={isOpen}>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={label}
            onClick={() => setIsOpen(!isOpen)}
          >
            <IconHelpCircle size={18} stroke={1.5} aria-hidden />
          </ActionIcon>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown
        maw="calc(100vw - 20px)"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setIsOpen(false);
        }}
      >
        {/* A long help scrolls. */}
        <Box mah="min(70dvh, 600px)" style={{ overflowY: "auto" }}>
          {children}
        </Box>
      </Popover.Dropdown>
    </Popover>
  );
}
