import type { Metadata } from "next";

import { EventLog } from "@/components/settings/EventLog.client";
import { parseEventLogQuery } from "@/lib/events/eventLog";
import { getEventLog } from "@/lib/events/getEventLog";

export const metadata: Metadata = { title: "Log" };

export interface PageProps {
  /** See `eventLogHref`. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** What was deleted for good or frozen; only for administrators. */
export default async function EventLogPage({ searchParams }: PageProps) {
  const query = parseEventLogQuery(await searchParams);
  return <EventLog log={await getEventLog(query)} />;
}
