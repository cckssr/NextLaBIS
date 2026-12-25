"use client";

import React from "react";
import Link from "next/link";
import {
  Anchor,
  Box,
  Breadcrumbs as MantineBreadcrumbs,
  Text,
} from "@mantine/core";
import type { Crumb } from "@/lib/breadcrumbs/model";

/**
 * Props for Breadcrumbs component.
 *
 * @property crumbs - Trail from the space down to the current entity, as
 *   resolved by `getBreadcrumbs()` in `lib/breadcrumbs/`
 */
export interface BreadcrumbsProps {
  crumbs: Crumb[];
}

/** Tooltip, if the code is not shown already. */
function codeOf({ label, code }: Crumb): string | undefined {
  return label === code ? undefined : code;
}

/**
 * Breadcrumb trail of an entity page (Space → Project → Collection → Object →
 * Dataset).
 *
 * Breadcrumbs show a trail of the current entity's parents.
 * Entity pages resolve the trail on the server with `getBreadcrumbs()` and
 * pass it in: the routes are flat (`/project/[permId]`), so the parents
 * cannot be read from the URL. Every level links to its page; the last one is
 * the current page and is not a link.
 *
 * Server/Client:
 * - Client Component: Anchor renders next/link, which a Server Component
 *   cannot pass as the `component` prop
 *
 * @returns The trail, or null for an empty trail
 */
export function Breadcrumbs({
  crumbs,
}: BreadcrumbsProps): React.ReactElement | null {
  if (crumbs.length === 0) {
    return null;
  }

  const parents = crumbs.slice(0, -1);
  const current = crumbs[crumbs.length - 1];

  return (
    <Box component="nav" aria-label="Breadcrumb">
      <MantineBreadcrumbs
        separator="/"
        // Long codes have no spaces: let the trail and the codes wrap
        // (Mantine sets white-space: nowrap on each item).
        styles={{
          root: { flexWrap: "wrap", overflowWrap: "anywhere" },
          breadcrumb: { whiteSpace: "normal" },
        }}
      >
        {/* Levels above, as links. */}
        {parents.map((c) => (
          <Anchor
            key={`${c.kind}:${c.id}`}
            component={Link}
            href={c.href}
            underline="hover"
            c="dimmed"
            title={codeOf(c)}
          >
            {c.label}
          </Anchor>
        ))}
        {/* The page itself. */}
        <Text
          key={`${current.kind}:${current.id}`}
          aria-current="page"
          title={codeOf(current)}
        >
          {current.label}
        </Text>
      </MantineBreadcrumbs>
    </Box>
  );
}
