import type { LoginInfo } from "./model";

/** From the environment variables `CONTACT_EMAIL` and `LOGIN_MESSAGE`. */
export function getLoginInfo(): LoginInfo {
  return {
    contactEmail: process.env.CONTACT_EMAIL?.trim() || undefined,
    message: process.env.LOGIN_MESSAGE?.trim() || undefined,
  };
}
