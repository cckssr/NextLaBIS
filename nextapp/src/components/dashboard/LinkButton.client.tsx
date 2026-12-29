"use client";

import { Button, type ButtonProps } from "@mantine/core";
import Link, { type LinkProps } from "next/link";
import type { ReactNode } from "react";

export interface LinkButtonProps
  extends ButtonProps, Pick<LinkProps, "href" | "scroll"> {
  children: ReactNode;
}

/**
 * A link that looks like a button. Server Components need it, because they
 * cannot pass `Link` to the `component` prop of a Mantine `Button`.
 */
export function LinkButton(props: LinkButtonProps) {
  return <Button component={Link} {...props} />;
}
