"use client";

import { Code, Stack, Text } from "@mantine/core";

import { PATTERN_RULE, PATTERN_TIPS } from "@/lib/search/advanced/help";
import classes from "../SearchTips.module.css";

/** How to write a pattern, in a few examples. */
export function PatternTips() {
  return (
    <Stack gap="xs">
      {/* Example on the left, what it finds on the right. */}
      <dl className={classes.tips}>
        {PATTERN_TIPS.map(({ pattern, tip }) => (
          <div key={pattern} className={classes.tip}>
            <dt>
              <Code>{pattern}</Code>
            </dt>
            <Text component="dd" size="sm" m={0}>
              {tip}
            </Text>
          </div>
        ))}
      </dl>
      <Text size="sm" c="dimmed">
        {PATTERN_RULE}
      </Text>
    </Stack>
  );
}
