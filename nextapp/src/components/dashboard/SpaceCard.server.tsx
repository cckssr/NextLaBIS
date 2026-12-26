import {
  Card,
  Group,
  Text,
  Title,
  Tooltip,
  Flex,
  Grid,
  GridCol,
  Pill,
} from "@mantine/core";
import {
  IconClock,
  IconFlask,
  IconFolder,
  IconUser,
} from "@tabler/icons-react";
import { toPlainText } from "@/lib/richText/richTextValue";
import { TagPill } from "@/components/shared/TagPill/TagPill";
import type { SpaceDisplayData } from "@/types/openbis";
import { RightsPill } from "@/components/shared/RightsPill/RightsPill";
import Link from "next/link";

import { formatRelativeTime } from "@/lib/utils/datetimeFunctions";
import { entityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";

/** Number of tags shown in the card header before collapsing the rest into a "+N" pill. */
export const MAX_VISIBLE_TAGS = 3;

/** One space on the dashboard; the whole card links to its page. */
export function SpaceCard({
  code,
  modificationDate,
  modifiedBy,
  numberOfProjects = 0,
  numberOfCollections = 0,
  description = "",
  tags = [],
  spaceRights = "OBSERVER",
}: SpaceDisplayData) {
  const formattedCode =
    code.charAt(0).toUpperCase() + code.slice(1).toLowerCase(); // TODO:: Replace with proper formatting logic
  const gridSpan = { md: "content" as const, sm: 6, xs: 12 };
  const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenTags = tags.slice(MAX_VISIBLE_TAGS);
  return (
    <Link
      href={entityHref("SPACE", code)}
      style={{ textDecoration: "none", display: "block" }}
    >
      <Card withBorder={true} p="lg" shadow="md" radius="lg">
        {/* TODO: Add hover effect with SSR still enabled */}
        {/* Code, the user's role, and as many tags as fit. */}
        <Flex
          gap="sm"
          pr="md"
          wrap="nowrap"
          align="center"
          style={{ overflow: "hidden" }}
        >
          <Title order={4} mr="lg">
            {formattedCode}
          </Title>
          <RightsPill role={spaceRights} />
          {visibleTags.map((tag, i) => (
            <TagPill key={i} label={tag} />
          ))}
          {hiddenTags.length > 0 && (
            <Tooltip label={hiddenTags.join(", ")} multiline maw={300}>
              <Pill
                style={{ flexShrink: 0 }}
                aria-label={`${hiddenTags.length} more tags: ${hiddenTags.join(", ")}`}
              >
                +{hiddenTags.length}
              </Pill>
            </Tooltip>
          )}
        </Flex>
        {/* Description. */}
        <Text c="dimmed" lineClamp={2}>
          {toPlainText(description)}
        </Text>
        {/* Number of projects and collections, last change. */}
        <Grid mt="xs" gap={0}>
          <GridCol span={gridSpan}>
            <Group gap={0} align="left">
              <IconFlask
                size={16}
                stroke={1.5}
                color="var(--mantine-color-dimmed)"
                aria-hidden
              />
              <Text size="xs" ml="xs" mr="lg" c="dimmed">
                {formatCount(numberOfProjects, "project")}
              </Text>
            </Group>
          </GridCol>
          <GridCol span={gridSpan}>
            <Group gap={0} align="left">
              <IconFolder
                size={16}
                stroke={1.5}
                color="var(--mantine-color-dimmed)"
                aria-hidden
              />
              <Text size="xs" ml="xs" mr="lg" c="dimmed">
                {formatCount(numberOfCollections, "collection")}
              </Text>
            </Group>
          </GridCol>
          <GridCol span={gridSpan}>
            <Tooltip label="Last modified by">
              <Group gap={0} align="left">
                <IconUser
                  size={16}
                  stroke={1.5}
                  color="var(--mantine-color-dimmed)"
                  aria-hidden
                />
                <Text size="xs" ml="xs" mr="lg" c="dimmed">
                  {modifiedBy}
                </Text>
              </Group>
            </Tooltip>
          </GridCol>
          <GridCol span={gridSpan}>
            <Tooltip label="Last modification date">
              <Group gap={0} align="left">
                <IconClock
                  size={16}
                  stroke={1.5}
                  color="var(--mantine-color-dimmed)"
                  aria-hidden
                />
                <Text size="xs" ml="xs" mr="lg" c="dimmed">
                  {formatRelativeTime(modificationDate)}
                </Text>
              </Group>
            </Tooltip>
          </GridCol>
        </Grid>
      </Card>
    </Link>
  );
}
