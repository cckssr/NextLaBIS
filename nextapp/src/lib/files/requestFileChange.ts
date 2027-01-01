import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { entityHref } from "@/lib/utils/entityHref";
import type { ChangeFiles } from "./fileChanges";

const ERRORS: Record<number, string> = {
  400: "openBIS does not accept this name.",
  401: SESSION_ENDED,
  403: "openBIS does not let you change these files. They may be frozen.",
  404: "It is not there any more. Reload the page.",
  409: "There is a file or folder with this name already.",
};

/** Changes files from the browser, through `/api/files`. */
export const requestFileChange: ChangeFiles = async (
  { kind, permId },
  change,
) => {
  const response = await fetch("/api/files", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner: entityHref(kind, permId), change }),
  }).catch(() => null);
  if (response?.ok) {
    const answer = await response.json().catch(() => null);
    if (answer) return answer;
  }
  return {
    ok: false,
    error:
      (response && ERRORS[response.status]) ??
      "No answer from openBIS. Reload the page to see whether it was done.",
  };
};
