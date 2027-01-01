import { runInSession } from "@/lib/auth/getSession";
import { fetchTypeChoices } from "@/lib/openbis/fetchTypeChoices";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getTypeChoicesMock } from "./mockProvider";
import type { TypeChoices } from "./typeSettings";

/**
 * Get what the forms for types let the user choose from, for the browser.
 *
 * @throws OpenbisError
 */
export const getTypeChoices = async (): Promise<TypeChoices> =>
  getOpenbisServer() ? runInSession(fetchTypeChoices) : getTypeChoicesMock();
