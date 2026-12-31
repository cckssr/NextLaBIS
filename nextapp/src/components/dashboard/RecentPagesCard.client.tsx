"use client";

import {
  Card,
  Group,
  Skeleton,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";
import Link from "next/link";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import {
  useNavigationEntities,
  useRecentPages,
} from "@/components/shared/useRecentPages";
import {
  navigationKey,
  navigationLabel,
  type LoadNavigationEntities,
} from "@/lib/navigation/model";
import { loadNavigationEntities } from "@/lib/navigation/navigationRequests";
import { entityHref } from "@/lib/utils/entityHref";
import classes from "./RecentPagesCard.module.css";

const MAX_SHOWN = 5;

export interface RecentPagesCardProps {
  /** By default from the routes of the app; keep it stable. */
  loadEntities?: LoadNavigationEntities;
}

/**
 * The entities the user opened last in this browser, on the dashboard. Shows
 * nothing without any.
 *
 * Client Component: only the browser knows them.
 */
export function RecentPagesCard({
  loadEntities = loadNavigationEntities,
}: RecentPagesCardProps) {
  const pages = useRecentPages("/dashboard");
  const nodes = useNavigationEntities(pages, loadEntities);
  if (nodes?.length === 0) return null;
  return (
    <Card withBorder p="lg" radius="lg">
      {/* Heading. */}
      <Group gap="md" align="center" mb="xs">
        <IconHistory size={20} aria-hidden />
        <Title order={2} size="h4">
          Recently opened
        </Title>
      </Group>
      {/* Links to the pages, or their free space while loading. */}
      <Stack component="ul" gap={0} className={classes.list}>
        {nodes
          ? nodes.slice(0, MAX_SHOWN).map((node) => {
              const Icon = ENTITY_KIND_ICONS[node.kind];
              return (
                <li key={navigationKey(node)}>
                  <UnstyledButton
                    component={Link}
                    href={entityHref(node.kind, node.permId)}
                    className={classes.link}
                  >
                    <Icon
                      size={18}
                      stroke={1.5}
                      className={classes.icon}
                      aria-hidden
                    />
                    <div className={classes.text}>
                      <Text size="sm" truncate>
                        {navigationLabel(node)}
                      </Text>
                      {node.name !== null && (
                        <Text size="xs" c="dimmed" truncate>
                          {node.code}
                        </Text>
                      )}
                    </div>
                  </UnstyledButton>
                </li>
              );
            })
          : pages.slice(0, MAX_SHOWN).map(({ kind, id }) => (
              <li key={`${kind}:${id}`} className={classes.link} aria-hidden>
                <Skeleton height={12} width="60%" />
              </li>
            ))}
      </Stack>
    </Card>
  );
}
