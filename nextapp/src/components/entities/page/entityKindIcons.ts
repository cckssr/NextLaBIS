import {
  IconDatabase,
  IconFlask,
  IconFolder,
  IconFolders,
  IconStack2,
  type Icon,
} from "@tabler/icons-react";

import type { OpenbisEntityKind } from "../../../lib/model/OpenBISModel";

export const ENTITY_KIND_ICONS: Record<OpenbisEntityKind, Icon> = {
  SPACE: IconFolders,
  PROJECT: IconFolder,
  COLLECTION: IconStack2,
  OBJECT: IconFlask,
  DATASET: IconDatabase,
};
