"use client";

import { Anchor, List, SimpleGrid, Text } from "@mantine/core";
import Link from "next/link";

import { ADVANCED_EXAMPLES } from "@/lib/search/advanced/examples";
import { searchHref } from "@/lib/search/searchQuery";

/** What an advanced search can do; each example is a link that fills the form. */
export function AdvancedExamples() {
  return (
    // Beside each other on the page, below each other in the help.
    <SimpleGrid
      type="container"
      cols={{ base: 1, "560px": 2 }}
      spacing="lg"
      verticalSpacing="sm"
    >
      {ADVANCED_EXAMPLES.map(({ topic, examples }) => (
        <div key={topic}>
          <Text size="sm" c="dimmed" mb={4}>
            {topic}
          </Text>
          <List size="sm" listStyleType="none" spacing={4}>
            {examples.map(({ label, where }) => (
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
      ))}
    </SimpleGrid>
  );
}
