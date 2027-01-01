import type { AppConfig } from "./model";
import { parseOperatorLinks } from "./parseOperatorLinks";

const DEFAULTS = {
  title: "NextLaBIS",
  description: "A modern ELN/LIMS interface for openBIS",
};

/** A variable that is missing or blank has its default. */
export function parseAppConfig(
  env: Readonly<Record<string, string | undefined>>,
): AppConfig {
  return {
    title: env.APP_TITLE?.trim() || DEFAULTS.title,
    description: env.APP_DESCRIPTION?.trim() || DEFAULTS.description,
    login: {
      contactEmail: env.CONTACT_EMAIL?.trim() || undefined,
      message: env.LOGIN_MESSAGE?.trim() || undefined,
    },
    links: parseOperatorLinks(env).links,
  };
}
