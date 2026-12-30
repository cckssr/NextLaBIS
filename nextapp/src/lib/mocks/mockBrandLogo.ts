import type { BrandLogo } from "@/lib/branding/model";

const toImage = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" ${svg}</svg>`)}`;

const createMark = (color: string) =>
  toImage(
    `viewBox="0 0 28 28"><circle cx="14" cy="14" r="13" fill="${color}"/><path d="M8 20 14 7l6 13z" fill="#fff"/>`,
  );

/** Logo of a made-up institute, as in a branding folder. */
export const mockBrandLogo: BrandLogo = {
  src: createMark("#0b6e6e"),
  darkSrc: createMark("#5cc2c2"),
};

/** Ten times as wide as high. */
export const mockWideBrandLogo: BrandLogo = {
  src: toImage(
    'viewBox="0 0 280 28"><rect width="280" height="28" rx="6" fill="#0b6e6e"/>',
  ),
};
