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
  VisuallyHidden,
  type GroupProps,
} from "@mantine/core";
import {
  IconClock,
  IconFlask,
  IconFolder,
  IconUser,
  type Icon as TablerIcon,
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

/**
 * Small icon with a value next to it, e.g. the number of projects. `label`
 * says what the value is, if it does not say so itself.
 */
function Metric({
  icon: Icon,
  label,
  children,
  ...others
}: GroupProps & { icon: TablerIcon; label?: string }) {
  return (
    <Group gap={0} align="left" {...others}>
      <Icon
        size={16}
        stroke={1.5}
        color="var(--mantine-color-dimmed)"
        aria-hidden
      />
      <Text size="xs" ml="xs" mr="lg" c="dimmed">
        {label && <VisuallyHidden>{label} </VisuallyHidden>}
        {children}
      </Text>
    </Group>
  );
}

/** One space on the dashboard; the whole card links to its page. */
export function SpaceCard({
  code,
  modificationDate,
  modifiedBy,
  numberOfProjects = 0,
  numberOfCollections = 0,
  description = "",
  tags = [],
  spaceRights,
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
          <Title order={3} size="h4" mr="lg">
            {formattedCode}
          </Title>
          {spaceRights && <RightsPill role={spaceRights} />}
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
            <Metric icon={IconFlask}>
              {formatCount(numberOfProjects, "project")}
            </Metric>
          </GridCol>
          <GridCol span={gridSpan}>
            <Metric icon={IconFolder}>
              {formatCount(numberOfCollections, "collection")}
            </Metric>
          </GridCol>
          {modifiedBy && (
            <GridCol span={gridSpan}>
              <Tooltip label="Last modified by">
                <Metric icon={IconUser} label="Last modified by">
                  {modifiedBy}
                </Metric>
              </Tooltip>
            </GridCol>
          )}
          <GridCol span={gridSpan}>
            <Tooltip label="Last modification date">
              <Metric icon={IconClock} label="Last modified">
                {formatRelativeTime(modificationDate)}
              </Metric>
            </Tooltip>
          </GridCol>
        </Grid>
      </Card>
    </Link>
  );
}
