import { runInSession } from "@/lib/auth/getSession";
import { sendSpaceUse } from "@/lib/openbis/elnSettings";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { toSaveFailure } from "@/lib/openbis/saveFailure";
import type { SpaceUse } from "./inventory";
import { setSpaceUseMock } from "./mockProvider";
import type { ChangeResult } from "./model";

/**
 * Moves a space to the inventory or the lab notebook, also in the openBIS ELN.
 *
 * @throws OpenbisError `session` or `server`
 */
export async function setSpaceUse(
  code: string,
  use: SpaceUse,
): Promise<ChangeResult> {
  if (!getOpenbisServer()) return setSpaceUseMock(code, use);
  try {
    await runInSession((session) => sendSpaceUse(session, code, use));
    return { ok: true };
  } catch (error) {
    const { formError } = toSaveFailure(error, {});
    return {
      ok: false,
      formError: formError ?? "openBIS refused the change.",
    };
  }
}
