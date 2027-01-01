import type { PersonRef } from "@/lib/model/OpenBISModel";

/**
 * Format user name for display.
 * Uses first and last name if available, otherwise falls back to user ID.
 *
 * @param user The user, or `undefined` / `null` if not loaded or not known.
 * @returns The name to show, or "" without a user.
 */
export function formatUserName(user: PersonRef | null | undefined): string {
  if (!user) return "";
  if (user.firstName || user.lastName) {
    return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  } else {
    return user.userId;
  }
}
