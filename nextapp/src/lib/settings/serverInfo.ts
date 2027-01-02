/** This server, matching `src/app/(app)/(misc)/settings/server`. */
export const SERVER_INFO_HREF = "/settings/server";

/** What openBIS tells every user about itself; `null` if it does not say. */
export interface OpenbisInfo {
  version: string | null;
  apiVersion: string | null;
  /** How users log in, e.g. `ldap-authentication-service`. */
  loginService: string | null;
  supportEmail: string | null;
  hasArchive: boolean | null;
  hasProjectObjects: boolean | null;
  /** Whether numbers in codes go on without gaps for each prefix. */
  hasContinuousCodes: boolean | null;
  hasAccessTokens: boolean | null;
  /** Longest time that an access token is valid, in days. */
  accessTokenDays: number | null;
  sftpPort: string | null;
  /** Names of the enabled plugins. */
  plugins: string[];
}

export interface ServerInfo {
  /** Version of NextLaBIS. */
  appVersion: string;
  /** `null` if the app shows mock data. */
  openbis: OpenbisInfo | null;
}

const SECONDS_PER_DAY = 86_400;

/**
 * Picks what can be shown. For an administrator, openBIS adds its complete
 * configuration with all passwords (`as-service-properties`), so nothing else
 * may leave the server.
 */
export function toOpenbisInfo(
  information: Readonly<Record<string, string | null>>,
): OpenbisInfo {
  const text = (key: string) => information[key]?.trim() || null;
  const flag = (key: string) => {
    const value = text(key);
    return value === null ? null : value === "true";
  };
  const seconds = Number(text("personal-access-tokens-max-validity-period"));
  return {
    version: text("openbis-version"),
    apiVersion: text("api-version"),
    loginService: text("authentication-service"),
    supportEmail: text("openbis.support.email"),
    hasArchive: flag("archiving-configured"),
    hasProjectObjects: flag("project-samples-enabled"),
    hasContinuousCodes: flag("create-continuous-sample-codes"),
    hasAccessTokens: flag("personal-access-tokens-enabled"),
    accessTokenDays: seconds > 0 ? Math.floor(seconds / SECONDS_PER_DAY) : null,
    sftpPort: text("admin.sftp-port"),
    plugins: (text("enabled-technologies") ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b)),
  };
}
