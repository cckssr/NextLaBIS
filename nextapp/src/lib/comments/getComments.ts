import { runAsUser } from "@/lib/auth/getSession";
import { logger } from "@/lib/logging/logger";
import { commonUsers } from "@/lib/mocks/commonUsers";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import { fetchPersons } from "@/lib/openbis/fetchPersons";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { parseCommentLog } from "./commentLog";
import type { EntityComments } from "./model";

/** The names of users, as far as they are known. */
async function getPersons(userIds: string[]): Promise<PersonRef[]> {
  if (!getOpenbisServer())
    return Object.values(commonUsers).filter(({ userId }) =>
      userIds.includes(userId),
    );
  try {
    return await runAsUser((session) => fetchPersons(session, userIds));
  } catch (error) {
    if (!(error instanceof OpenbisError)) throw error;
    // The comments can be read without the names, too.
    logger.warn("The authors of comments could not be loaded", error);
    return [];
  }
}

/**
 * Get the comments of an entity from its properties, with the names of their
 * authors.
 *
 * @param assignments Property assignments of the entity's type
 * @param properties Stored values of the entity
 * @returns `null` if entities of this type have no comments
 */
export async function getComments(
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): Promise<EntityComments | null> {
  const log = assignments.find(isCommentLog);
  if (!log) return null;
  const stored = parseCommentLog(properties[log.propertyType.code]);
  if (!stored) return { readable: false };

  const userIds = new Set(stored.flatMap(({ userId }) => userId ?? []));
  const persons = new Map(
    (await getPersons([...userIds])).map((person) => [person.userId, person]),
  );
  return {
    readable: true,
    comments: stored.map(({ userId, ...comment }) => ({
      ...comment,
      author: userId === null ? null : (persons.get(userId) ?? { userId }),
    })),
  };
}
