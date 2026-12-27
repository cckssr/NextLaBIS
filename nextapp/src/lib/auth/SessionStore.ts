/** Sign-in of one browser. */
export interface BrowserSession {
  /** The user as openBIS writes them, not as they were typed. */
  userId: string;
  /** Token of the openBIS session; all browsers of a user share it. */
  token: string;
}

/**
 * Where the NextLaBIS server keeps the browsers that are signed in. Everything
 * is async, so that a database can replace the memory. Whoever can read the
 * store can act as every user in it.
 */
export interface SessionStore {
  /** @returns The id for the cookie of the browser; it cannot be guessed */
  add(session: BrowserSession): Promise<string>;
  /** Also counts as use. `null` if it is unknown or was not used for long. */
  get(id: string): Promise<BrowserSession | null>;
  /** Any session of the user, to share its token. */
  findByUser(userId: string): Promise<BrowserSession | null>;
  remove(id: string): Promise<void>;
  /** Removes all browsers that share an openBIS session, after it has ended. */
  removeByToken(token: string): Promise<void>;
}
