import type { PropertiesOverview } from "@/lib/entities/model";
import type { OpenbisObjectDetail } from "@/lib/model/OpenBISModel";

/** Everything the page of one object shows. */
export interface ObjectOverview extends PropertiesOverview {
  object: OpenbisObjectDetail;
}
