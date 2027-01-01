/** Translates DTOs into results of a search. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { SearchHit } from "@/lib/search/model";
import { placeOfIdentifier } from "@/lib/search/searchHits";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  Ref,
  SampleDto,
  SpaceDto,
} from "./dto";
import type { DtoReader } from "./dtoReader";
import { toCollectionRow, toDatasetRow, toObjectRow, toRef } from "./toModel";

/** A result without the reason why it was found. */
export type Hit = Omit<SearchHit, "match">;

export function toPlaceHit(
  reader: DtoReader,
  kind: Extract<OpenbisEntityKind, "SPACE" | "PROJECT">,
  ref: Ref<SpaceDto> | Ref<ProjectDto>,
): Hit {
  const { permId, code, identifier } = toRef(reader, kind, ref);
  return {
    kind,
    permId,
    code,
    name: null,
    place: placeOfIdentifier(identifier ?? ""),
  };
}

export function toCollectionHit(
  reader: DtoReader,
  ref: Ref<ExperimentDto>,
): Hit {
  const row = toCollectionRow(reader, ref);
  const { kind, permId, code, name, type, identifier } = row;
  const place = placeOfIdentifier(identifier);
  return { kind, permId, code, name, typeCode: type.code, place };
}

export function toObjectHit(reader: DtoReader, ref: Ref<SampleDto>): Hit {
  const row = toObjectRow(reader, ref);
  const { kind, permId, code, name, type, identifier, collection } = row;
  const place = collection?.identifier ?? placeOfIdentifier(identifier);
  const hit = { kind, permId, code, name, typeCode: type.code, place };
  return collection ? { ...hit, identifier } : hit;
}

export function toDatasetHit(reader: DtoReader, ref: Ref<DataSetDto>): Hit {
  const row = toDatasetRow(reader, ref);
  const { kind, permId, code, name, type, object, collection } = row;
  const place = (object ?? collection)?.identifier ?? "";
  return { kind, permId, code, name, typeCode: type.code, place };
}
