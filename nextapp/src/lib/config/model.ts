import type { LoginInfo } from "@/lib/auth/model";

/** What the operator of a server can set, see `docs/modules/configuration.md`. */
export interface AppConfig {
  /** Name of this installation, in the header and in the browser tab. */
  title: string;
  /** For search engines and link previews. */
  description: string;
  /** What the login page shows in addition. */
  login: LoginInfo;
}
