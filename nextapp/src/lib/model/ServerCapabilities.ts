/**
 * What the connected openBIS server can do. NextLaBIS supports openBIS 7 and
 * the newest 20.10 release; the UI offers a feature only if the server has it.
 */
export interface ServerCapabilities {
  /** Major version of the API, known before login: 3 is openBIS 20.10. */
  majorVersion: 3 | 7;
  /** e.g. "7.1.0" or "20.10.13.1". */
  release: string;
  /** Data types `JSON` and `ARRAY_*`. */
  arrayAndJsonTypes: boolean;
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
