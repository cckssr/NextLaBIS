/** What an installation adds to the login page; every part is optional. */
export interface LoginInfo {
  /** Who helps with the login. */
  contactEmail?: string;
  /** Plain text, e.g. which account to use. */
  message?: string;
}
