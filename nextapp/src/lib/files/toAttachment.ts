/**
 * The header `Content-Disposition` that makes a browser save a file under the
 * last part of its path. Any character is possible in the name (RFC 8187).
 */
export function toAttachment(path: string): string {
  const name = path.split("/").at(-1) ?? "";
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename*=UTF-8''${encoded}`;
}
