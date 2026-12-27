"use client";

import { ActionIcon, Popover, SimpleGrid } from "@mantine/core";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { IconOmega } from "@tabler/icons-react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";

import classes from "./RichText.module.css";

export interface RichTextSymbolButtonProps {
  editor: Editor;
}

/** Symbols of lab notes that a keyboard lacks, with their names. */
const SYMBOLS: readonly (readonly [string, string])[] = [
  ["°", "Degree"],
  ["µ", "Micro"],
  ["Å", "Ångström"],
  ["Ω", "Ohm"],
  ["±", "Plus or minus"],
  ["×", "Times"],
  ["·", "Middle dot"],
  ["‰", "Per mille"],
  ["≈", "Approximately"],
  ["≠", "Not equal"],
  ["≤", "At most"],
  ["≥", "At least"],
  ["→", "Arrow right"],
  ["⇌", "Equilibrium"],
  ["Δ", "Delta (capital)"],
  ["∞", "Infinity"],
  ["α", "Alpha"],
  ["β", "Beta"],
  ["γ", "Gamma"],
  ["δ", "Delta"],
  ["ε", "Epsilon"],
  ["η", "Eta"],
  ["θ", "Theta"],
  ["λ", "Lambda"],
  ["π", "Pi"],
  ["σ", "Sigma"],
  ["φ", "Phi"],
  ["ω", "Omega"],
];

/** Inserts a symbol such as ° or µ at the cursor. */
export function RichTextSymbolButton({ editor }: RichTextSymbolButtonProps) {
  const [opened, setOpened] = useState(false);

  function insert(symbol: string) {
    setOpened(false);
    editor.chain().focus().insertContent({ type: "text", text: symbol }).run();
  }

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-start"
      trapFocus
      shadow="md"
      withinPortal
    >
      <Popover.Target>
        <MantineEditor.Control
          data-toolbar-toggle
          className={classes.control}
          aria-label="Insert symbol"
          title="Insert symbol"
          onClick={() => setOpened((current) => !current)}
        >
          <IconOmega size={18} stroke={1.75} aria-hidden />
        </MantineEditor.Control>
      </Popover.Target>
      <Popover.Dropdown
        p="xs"
        aria-label="Symbols"
        // The toolbar around it has its own keys.
        onKeyDown={(event) => event.stopPropagation()}
      >
        <SimpleGrid cols={7} spacing={2} verticalSpacing={2}>
          {SYMBOLS.map(([symbol, name]) => (
            <ActionIcon
              key={symbol}
              variant="subtle"
              color="gray"
              size="lg"
              c="var(--mantine-color-text)"
              aria-label={name}
              title={name}
              onClick={() => insert(symbol)}
            >
              {symbol}
            </ActionIcon>
          ))}
        </SimpleGrid>
      </Popover.Dropdown>
    </Popover>
  );
}
