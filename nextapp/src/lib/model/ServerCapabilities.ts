/**
 * What the connected openBIS server can do. NextLaBIS supports openBIS 7 and
 * the newest 20.10 release; the UI offers a feature only if the server has it.
 */
export interface ServerCapabilities {
  /**
   * Major version of the API (`getMajorVersion`), known before login. This is
   * not the release number: 20.10 returns 3, openBIS 7 returns 7. The releases
   * 6.x were early access versions of openBIS 7 and are not supported.
   */
  majorVersion: 3 | 7;
  /** e.g. "7.1.0" or "20.10.13.1"; the server tells it only after login. */
  release?: string;
  /** Data types `JSON` and `ARRAY_*`. */
  arrayAndJsonTypes: boolean;
  /** Groups of object types. */
  typeGroups: boolean;
  /** Property types that hold several values. */
  multiValue: boolean;
  /** `pattern` and `unique` on property assignments. */
  assignmentPatternUnique: boolean;
  /** Files directly on objects and collections (AFS). */
  afs: boolean;
  /** Legacy data type `MATERIAL`; read-only in NextLaBIS. */
  material: boolean;
  /** Internal property codes start with `$` (`$NAME` instead of `NAME`). */
  dollarInternalCodes: boolean;
}
