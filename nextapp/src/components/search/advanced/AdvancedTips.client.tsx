"use client";

import { SimpleGrid, Stack, Text } from "@mantine/core";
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
    // Beside each other if there is room, so that all of it is visible.
    <SimpleGrid type="container" cols={{ base: 1, "520px": 2 }} spacing="xl">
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
            “Related” adds conditions about e.g. a parent. One and the same
            parent has to match them.
          </Text>
        </Part>
        <Part title="Patterns">
          <PatternTips />
        </Part>
      </Stack>
      {/* Links that fill the form. */}
      <Part title="Examples">
        <AdvancedExamples />
      </Part>
    </SimpleGrid>
  );
}
