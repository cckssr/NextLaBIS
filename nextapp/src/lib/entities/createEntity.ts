import { runInSession } from "@/lib/auth/getSession";
import { createCollectionMock } from "@/lib/collections/newCollectionProvider";
import { createObjectMock } from "@/lib/objects/newObjectProvider";
import {
  createProject,
  createSpace,
  createTypedEntity,
} from "@/lib/openbis/createEntity";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { createProjectMock } from "@/lib/projects/newProjectProvider";
import { createSpaceMock } from "@/lib/spaces/newSpaceProvider";
import type { AnyEntityCreation } from "./entityCreation";
import type { EntityCreationResult } from "./newEntity";

/**
 * Create a space, a project, a collection, or an object.
 * Without an openBIS server, it is kept until the server restarts.
 *
 * @throws OpenbisError `session` or `server`; everything the user can do
 *   something about is in the result
 */
export async function createEntity(
  creation: AnyEntityCreation,
): Promise<EntityCreationResult> {
  const hasServer = getOpenbisServer() !== null;
  switch (creation.kind) {
    case "SPACE":
      return hasServer
        ? runInSession((session) => createSpace(session, creation.data))
        : createSpaceMock(creation.data);
    case "PROJECT":
      return hasServer
        ? runInSession((session) => createProject(session, creation.data))
        : createProjectMock(creation.data);
    case "COLLECTION":
    case "OBJECT": {
      const { kind, data } = creation;
      if (hasServer)
        return runInSession((session) =>
          createTypedEntity(session, kind, data),
        );
      return kind === "OBJECT"
        ? createObjectMock(data)
        : createCollectionMock(data);
    }
  }
}
