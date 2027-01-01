import { Image } from "@mantine/core";
import { IconNotebook } from "@tabler/icons-react";

import type { BrandLogo } from "@/lib/branding/model";

export interface AppLogoProps {
  /** Logo of the operator. @default the icon of the app */
  logo?: BrandLogo;
  /** Height in pixels; a wide logo gets up to four times as wide. */
  size: number;
  className?: string;
}

/** Logo beside the name of the app. Decorative: the name is always next to it. */
export function AppLogo({ logo, size, className }: AppLogoProps) {
  if (!logo)
    return (
      <IconNotebook
        size={size}
        stroke={1.5}
        className={className}
        aria-hidden
      />
    );

  const imageProps = {
    alt: "",
    h: size,
    w: "auto",
    maw: size * 4,
    fit: "contain" as const,
    flex: "none",
    radius: 0,
    className,
  };
  return (
    <>
      <Image {...imageProps} src={logo.src} darkHidden={!!logo.darkSrc} />
      {logo.darkSrc && <Image {...imageProps} src={logo.darkSrc} lightHidden />}
    </>
  );
}
