"use client";

import { Button, Text } from "@mantine/core";
import { useState } from "react";

import type { TextDiff } from "@/lib/history/textDiff";
import classes from "./TextDiffView.module.css";

const ELEMENTS = { same: "span", added: "ins", removed: "del" } as const;

export interface TextDiffViewProps {
  diff: TextDiff;
}

/**
 * What changed in a long text: the changed words with a few around them. The
 * whole text opens below, if the excerpt leaves something out.
 */
export function TextDiffView({ diff: { excerpt, full } }: TextDiffViewProps) {
  const [isFull, setFull] = useState(false);
  return (
    <div>
      {/* The words, marked as added or removed. */}
      <Text size="sm" className={classes.text}>
        {(isFull && full ? full : excerpt).map(({ kind, text }, index) => {
          const Part = ELEMENTS[kind];
          return <Part key={index}>{text}</Part>;
        })}
      </Text>
      {/* Switches between the excerpt and the whole text. */}
      {full && (
        <Button
          size="compact-xs"
          variant="default"
          mt={4}
          aria-expanded={isFull}
          onClick={() => setFull(!isFull)}
        >
          {isFull ? "Show changes only" : "Show full text"}
        </Button>
      )}
    </div>
  );
}
