/** Names an error on the server to the browser, which learns nothing else. */
export const ERROR_CODE_HEADER = "X-Error-Code";

/** The code of a failed answer, if the server gave it one. */
export const readErrorCode = (response: Response): string | undefined =>
  response.headers.get(ERROR_CODE_HEADER) ?? undefined;
