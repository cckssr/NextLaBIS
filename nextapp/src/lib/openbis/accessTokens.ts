/** Personal access tokens, with which programs sign in as a user. */
import { createHash } from "node:crypto";

import {
  getTokenState,
  type AccessTokens,
  type NewAccessToken,
  type TokenCreationResult,
  type TokenRevocationResult,
} from "@/lib/accessTokens/accessToken";
import type { AccessTokenDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";
import { fetchSessionUser } from "./session";
import { toPerson } from "./toModel";

/** openBIS keeps it with the deletion, and demands one. */
const DELETION_REASON = "Revoked in NextLaBIS";

/** The `permId` of a token is the secret itself, so nobody else may get it. */
const toTokenId = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");

const searchTokens = (session: OpenbisSession) =>
  callOpenbis<SearchResultDto<AccessTokenDto>>(
    session,
    "searchPersonalAccessTokens",
    [
      dto("pat.search.PersonalAccessTokenSearchCriteria"),
      dto("pat.fetchoptions.PersonalAccessTokenFetchOptions", {
        owner: PERSON,
      }),
    ],
  );

const toPermId = (secret: string) =>
  dto("pat.id.PersonalAccessTokenPermId", { permId: secret });

/** The tokens the user may see, without their secrets. */
export async function fetchAccessTokens(
  session: OpenbisSession,
): Promise<AccessTokens> {
  const information = await callOpenbis<Record<string, string | undefined>>(
    session,
    "getServerInformation",
  );
  const toMs = (key: string) =>
    Number(information[`personal-access-tokens-${key}`] ?? 0) * 1000;
  const maxValidity = toMs("max-validity-period");
  if (information["personal-access-tokens-enabled"] !== "true")
    return { isEnabled: false, maxValidity, tokens: [] };

  const [user, result] = await Promise.all([
    fetchSessionUser(session),
    searchTokens(session),
  ]);
  const warningPeriod = toMs("validity-warning-period");
  const now = new Date();
  const reader = createDtoReader(result);
  const tokens = result.objects
    .map((ref) => reader.read(ref))
    .map((token) => {
      const owner = toPerson(reader, token.owner);
      if (!owner) throw new OpenbisError("server", "A token has no owner");
      const validTo = new Date(token.validToDate);
      return {
        id: toTokenId(token.permId.permId),
        name: token.sessionName,
        owner,
        isOwn: owner.userId === user.userId,
        created: new Date(token.registrationDate),
        validTo,
        state: getTokenState(validTo, now, warningPeriod),
        lastUsed: token.accessDate === null ? null : new Date(token.accessDate),
      };
    })
    .sort((a, b) => b.created.getTime() - a.created.getTime());
  return { isEnabled: true, maxValidity, tokens };
}

/** When a new token ends. Without it, the user still needs the secret. */
async function fetchEnd(session: OpenbisSession, secret: string) {
  const result = await searchTokens(session);
  const reader = createDtoReader(result);
  const token = result.objects
    .map((ref) => reader.read(ref))
    .find(({ permId }) => permId.permId === secret);
  return token && new Date(token.validToDate).toISOString();
}

/** Creates a token of the user. openBIS may make it end earlier. */
export async function sendNewAccessToken(
  session: OpenbisSession,
  { name, validTo }: NewAccessToken,
): Promise<TokenCreationResult> {
  try {
    const [{ permId }] = await callOpenbis<{ permId: string }[]>(
      session,
      "createPersonalAccessTokens",
      [
        [
          dto("pat.create.PersonalAccessTokenCreation", {
            sessionName: name,
            validFromDate: Date.now(),
            validToDate: validTo.getTime(),
          }),
        ],
      ],
    );
    return {
      ok: true,
      secret: permId,
      validTo: await fetchEnd(session, permId).catch(() => undefined),
    };
  } catch (error) {
    return toTokenFailure(error);
  }
}

/** Deletes a token. Programs that use it lose their access at once. */
export async function sendTokenRevocation(
  session: OpenbisSession,
  id: string,
): Promise<TokenRevocationResult> {
  try {
    const result = await searchTokens(session);
    const reader = createDtoReader(result);
    const token = result.objects
      .map((ref) => reader.read(ref))
      .find(({ permId }) => toTokenId(permId.permId) === id);
    if (!token) return { ok: false, formError: "This token no longer exists." };
    await callOpenbis(session, "deletePersonalAccessTokens", [
      [toPermId(token.permId.permId)],
      dto("pat.delete.PersonalAccessTokenDeletionOptions", {
        reason: DELETION_REASON,
      }),
    ]);
    return { ok: true };
  } catch (error) {
    return toTokenFailure(error);
  }
}

function toTokenFailure(error: unknown) {
  const failure = toSaveFailure(error, {});
  return { ok: false as const, formError: failure.formError ?? "" };
}
