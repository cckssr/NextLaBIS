/**
 * Links to objects inside a rich text. The text stores the address of the
 * object in the ELN, so that a click works there, too; NextLaBIS opens its own
 * page instead. See docs/modules/shared-components.md.
 */
import { OPENBIS_TIMESTAMP_PERMID_REGEX } from "../model/OpenBISModel";
import { entityHref, parseEntityHref } from "../utils/entityHref";

const ELN_PATH = "/openbis/webapp/eln-lims/";
const OBJECT_VIEW = "showViewSamplePageFromPermId";
/** Stands for the server in an address without one. */
const NO_ORIGIN = "http://no-origin.invalid";

/** Address of an object in the ELN, without a server: it has several names. */
export function elnObjectAddress(permId: string): string {
  const params = new URLSearchParams({
    menuUniqueId: "null",
    viewName: OBJECT_VIEW,
    viewData: permId,
  });
  return `${ELN_PATH}?${params}`;
}

/** The ELN writes a permId as it is, in quotes, or as part of an object. */
function readViewData(viewData: string): string {
  try {
    const data: unknown = JSON.parse(viewData);
    if (typeof data === "string") return data;
    if (typeof data === "object" && data && "permIdOrIdentifier" in data)
      return String(data.permIdOrIdentifier);
  } catch {
    // Not JSON: the permId itself.
  }
  return viewData;
}

/**
 * The permId of the object that an address of the ELN leads to; `null` for
 * every other address, also for an ELN on another server.
 *
 * @param openbisOrigin - Of the own openBIS server, e.g. `https://openbis.example.org`
 */
export function parseElnObjectAddress(
  address: string,
  openbisOrigin?: string,
): string | null {
  if (!URL.canParse(address, NO_ORIGIN)) return null;
  const { origin, pathname, searchParams } = new URL(address, NO_ORIGIN);
  if (origin !== NO_ORIGIN && origin !== openbisOrigin) return null;
  if (`${pathname}/`.replace(/\/+$/, "/") !== ELN_PATH) return null;
  if (searchParams.get("viewName") !== OBJECT_VIEW) return null;
  const permId = readViewData(searchParams.get("viewData") ?? "");
  return OPENBIS_TIMESTAMP_PERMID_REGEX.test(permId) ? permId : null;
}

/** The page of NextLaBIS for an address of the ELN, or `null`. */
export function toObjectPage(
  address: string,
  openbisOrigin?: string,
): string | null {
  const permId = parseElnObjectAddress(address, openbisOrigin);
  return permId && entityHref("OBJECT", permId);
}

/**
 * An address as the text stores it: that of an object page of NextLaBIS
 * becomes the one in the ELN, all others stay.
 *
 * @param appOrigin - `location.origin`
 */
export function toStoredAddress(address: string, appOrigin: string): string {
  if (!URL.canParse(address)) return address;
  const { origin, pathname, search } = new URL(address);
  const entity = origin === appOrigin ? parseEntityHref(pathname) : null;
  // Not a page below it, e.g. its history.
  const isObjectPage =
    entity?.kind === "OBJECT" &&
    search === "" &&
    OPENBIS_TIMESTAMP_PERMID_REGEX.test(entity.id) &&
    pathname === entityHref("OBJECT", entity.id);
  return isObjectPage ? elnObjectAddress(entity.id) : address;
}
