import { connection } from "next/server";

import { getBrandingFolder } from "./getBrandingFolder";
import { readNotice } from "./readNotice";

/** What the operator wants to tell all users, e.g. planned maintenance. */
export async function getNotice(): Promise<string | undefined> {
  await connection();
  const folder = getBrandingFolder();
  return folder ? readNotice(folder) : undefined;
}
