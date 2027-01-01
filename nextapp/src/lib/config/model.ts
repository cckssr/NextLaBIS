import type { LoginInfo } from "@/lib/auth/model";

/** A link of the operator, e.g. to the imprint. */
export interface OperatorLink {
  label: string;
  href: string;
}

/** What the operator of a server can set, see `docs/modules/configuration.md`. */
export interface AppConfig {
  /** Name of this installation, in the header and in the browser tab. */
  title: string;
  /** For search engines and link previews. */
  description: string;
  /** What the login page shows in addition. */
  login: LoginInfo;
  /** Shown on every page; empty if none is set. */
  links: OperatorLink[];
}
