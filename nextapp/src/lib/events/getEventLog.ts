import { runAsUser } from "@/lib/auth/getSession";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { fetchEventLog } from "@/lib/openbis/fetchEventLog";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { EventLogQuery } from "./eventLog";
import { getEventLogMock } from "./mockProvider";
import type { EventLogPageData } from "./model";

/**
 * Get a page of the log of final deletions and freezes.
 *
 * @returns `null` if the user is no administrator of the server: openBIS
 *   refuses the log to everyone else
 */
export async function getEventLog(
  query: EventLogQuery,
): Promise<EventLogPageData | null> {
  if (!getOpenbisServer()) return { query, ...getEventLogMock(query) };
  if (!(await getCanManageTypes())) return null;
  return {
    query,
    ...(await runAsUser((session) => fetchEventLog(session, query))),
  };
}
