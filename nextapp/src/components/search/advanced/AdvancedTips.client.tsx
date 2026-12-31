"use client";

import { Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

import { COMBINE_TIPS } from "@/lib/search/advanced/help";
import classes from "../SearchTips.module.css";
import { AdvancedExamples } from "./AdvancedExamples.client";
import { PatternTips } from "./PatternTips.client";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <Text size="sm" fw={600} mb={4}>
        {title}
      </Text>
      {children}
    </div>
  );
}

/** How to build an advanced search: groups, relatives, patterns, and examples. */
export function AdvancedTips() {
  return (
    <Stack gap="md">
      {/* How conditions belong together. */}
      <Part title="Groups">
        <dl className={classes.tips}>
          {Object.entries(COMBINE_TIPS).map(([combine, tip]) => (
            <div key={combine} className={classes.tip}>
              <Text component="dt" size="sm">
                {combine}
              </Text>
              <Text component="dd" size="sm" c="dimmed" m={0}>
                {tip}
              </Text>
            </div>
          ))}
        </dl>
        <Text size="sm" c="dimmed" mt={6}>
          “Related” adds conditions about e.g. a parent. One and the same parent
          has to match them.
        </Text>
      </Part>
      <Part title="Patterns">
        <PatternTips />
      </Part>
      {/* Links that fill the form. */}
      <AdvancedExamples />
    </Stack>
  );
}
