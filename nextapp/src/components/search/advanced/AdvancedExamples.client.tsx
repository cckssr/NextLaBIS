"use client";

import { Anchor, List, Text } from "@mantine/core";
import Link from "next/link";

import { ADVANCED_EXAMPLES } from "@/lib/search/advanced/examples";
import { searchHref } from "@/lib/search/searchQuery";

/** What an advanced search can do; each example is a link that fills the form. */
export function AdvancedExamples() {
  return (
    <div>
      <Text size="sm" c="dimmed" mb={4}>
        Examples
      </Text>
      <List size="sm" listStyleType="none" spacing={4}>
        {ADVANCED_EXAMPLES.map(({ label, where }) => (
          <List.Item key={where}>
            <Anchor
              component={Link}
              size="sm"
              prefetch={false}
              href={searchHref({ kind: "OBJECT", where })}
            >
              {label}
            </Anchor>
          </List.Item>
        ))}
      </List>
    </div>
  );
}
