import type { TypeKind } from "@/lib/masterdata/model";
import { DATA_TYPES, type TypeChoices } from "@/lib/masterdata/typeSettings";
import type { SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchEntityTypeList } from "./fetchTypeDefinitions";
import { getServerCapabilities } from "./getServerCapabilities";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

interface PluginDto {
  name: string;
  pluginType: string;
  entityKinds: string[] | null;
  available: boolean;
}

const LEGACY_KINDS: Record<TypeKind, string> = {
  OBJECT: "SAMPLE",
  COLLECTION: "EXPERIMENT",
  DATASET: "DATA_SET",
};

async function search<T extends object>(
  session: OpenbisSession,
  method: string,
  area: string,
  name: string,
): Promise<T[]> {
  const result = await callOpenbis<SearchResultDto<T>>(session, method, [
    dto(`${area}.search.${name}SearchCriteria`),
    dto(`${area}.fetchoptions.${name}FetchOptions`),
  ]);
  const reader = createDtoReader(result);
  return result.objects.map((ref) => reader.read(ref));
}

/** Loads what the forms for types let the user choose from. */
export async function fetchTypeChoices(
  session: OpenbisSession,
): Promise<TypeChoices> {
  const [vocabularies, plugins, objectTypes, server] = await Promise.all([
    search<{ code: string; description: string | null }>(
      session,
      "searchVocabularies",
      "vocabulary",
      "Vocabulary",
    ),
    search<PluginDto>(session, "searchPlugins", "plugin", "Plugin"),
    fetchEntityTypeList(session, "OBJECT"),
    getServerCapabilities(session),
  ]);
  const pluginsFor = (kind: TypeKind) =>
    plugins
      .filter(
        ({ pluginType, entityKinds, available }) =>
          pluginType === "ENTITY_VALIDATION" &&
          available &&
          // Without a kind, it is for all.
          (!entityKinds?.length || entityKinds.includes(LEGACY_KINDS[kind])),
      )
      .map(({ name }) => name)
      .sort();
  return {
    dataTypes: DATA_TYPES.filter(
      (type) =>
        server.arrayAndJsonTypes ||
        (type !== "JSON" && !type.startsWith("ARRAY_")),
    ),
    vocabularies: vocabularies
      .map(({ code, description }) => ({
        code,
        description: description || undefined,
      }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    objectTypes: objectTypes.map(({ code, description }) => ({
      code,
      description,
    })),
    validationPlugins: {
      OBJECT: pluginsFor("OBJECT"),
      COLLECTION: pluginsFor("COLLECTION"),
      DATASET: pluginsFor("DATASET"),
    },
    canBeMultiValue: server.multiValue,
  };
}
