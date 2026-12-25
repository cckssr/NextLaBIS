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
import TagPill from "../shared/TagPill/TagPill";
import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import RightsPill from "../shared/RightsPill/RightsPill";
import Link from "next/link";

import { formatRelativeTime } from "@/lib/utils/datetimeFunctions";
import { formatCount } from "@/lib/utils/pluralize";

/** Number of tags shown in the card header before collapsing the rest into a "+N" pill. */
export const MAX_VISIBLE_TAGS = 3;

/**
 * Props for SpaceCard component.
 * TODO: Replace with Space model type
 */
interface SpaceCardProps {
  code: string;
  modificationDate: Date;
  modifiedBy: string;
  numberOfProjects?: number;
  numberOfCollections?: number;
  description?: string;
  tags?: string[]; // TODO: Replace with proper Tag type
  spaceRights?: OpenbisRole;
}
/**
 * SpaceCard component shows information about a single space.
 */
export function SpaceCard({
  code,
  modificationDate,
  modifiedBy,
  numberOfProjects = 0,
  numberOfCollections = 0,
  description = "",
  tags = [],
  spaceRights = "OBSERVER",
}: SpaceCardProps) {
  const formattedCode =
    code.charAt(0).toUpperCase() + code.slice(1).toLowerCase(); // TODO:: Replace with proper formatting logic
  const gridSpan = { md: "content" as const, sm: 6, xs: 12 };
  const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenTags = tags.slice(MAX_VISIBLE_TAGS);
  return (
    <Link
      href={`/space/${encodeURIComponent(code)}`}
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
          {description}
        </Text>
        {/* Number of projects and collections, last change. */}
        <Grid mt="xs" gap={0}>
          <GridCol span={gridSpan}>
            <Group gap={0} align="left">
              <IconFlask size={16} stroke="dimmed" />
              <Text size="xs" ml="xs" mr="lg" c="dimmed">
                {formatCount(numberOfProjects, "project")}
              </Text>
            </Group>
          </GridCol>
          <GridCol span={gridSpan}>
            <Group gap={0} align="left">
              <IconFolder size={16} stroke="dimmed" />
              <Text size="xs" ml="xs" mr="lg" c="dimmed">
                {formatCount(numberOfCollections, "collection")}
              </Text>
            </Group>
          </GridCol>
          <GridCol span={gridSpan}>
            <Tooltip label="Last modified by">
              <Group gap={0} align="left">
                <IconUser size={16} stroke="dimmed" />
                <Text size="xs" ml="xs" mr="lg" c="dimmed">
                  {modifiedBy}
                </Text>
              </Group>
            </Tooltip>
          </GridCol>
          <GridCol span={gridSpan}>
            <Tooltip label="Last modification date">
              <Group gap={0} align="left">
                <IconClock size={16} stroke="dimmed" />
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
