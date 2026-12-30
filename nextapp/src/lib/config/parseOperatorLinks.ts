import type { OperatorLink } from "./model";

const VARIABLES = {
  IMPRINT_URL: "Imprint",
  PRIVACY_URL: "Privacy",
  HELP_URL: "Help",
} as const;

const PROTOCOLS = ["https:", "http:", "mailto:"];

export interface ParsedOperatorLinks {
  links: OperatorLink[];
  /** Variables whose value is no address; their links are left out. */
  invalid: string[];
}

/** The links of the operator, in the order in which they are shown. */
export function parseOperatorLinks(
  env: Readonly<Record<string, string | undefined>>,
): ParsedOperatorLinks {
  const links: OperatorLink[] = [];
  const invalid: string[] = [];
  for (const [name, label] of Object.entries(VARIABLES)) {
    const value = env[name]?.trim();
    if (!value) continue;
    const url = URL.parse(value);
    if (url && PROTOCOLS.includes(url.protocol))
      links.push({ label, href: url.href });
    else invalid.push(name);
  }
  return { links, invalid };
}
