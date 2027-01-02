import { runAsUser } from "@/lib/auth/getSession";
import { APP_VERSION } from "@/lib/config/version";
import { fetchServerInformation } from "@/lib/openbis/getServerCapabilities";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { toOpenbisInfo, type ServerInfo } from "./serverInfo";

/** Get the versions and the configuration that every user may see. */
export const getServerInfo = async (): Promise<ServerInfo> => ({
  appVersion: APP_VERSION,
  openbis: getOpenbisServer()
    ? toOpenbisInfo(await runAsUser(fetchServerInformation))
    : null,
});
