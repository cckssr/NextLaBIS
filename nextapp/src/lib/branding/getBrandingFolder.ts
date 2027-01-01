/** Path of the branding folder, or `undefined` for the default look. */
export function getBrandingFolder(): string | undefined {
  return process.env.BRANDING_DIR?.trim() || undefined;
}
