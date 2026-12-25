import type { OpenbisRole } from "@/lib/model/OpenBISModel";

/**
 * Shared global types for OpenBIS entities.
 */

/**
 * Space data for display in cards and lists.
 * This is a simplified view model for Phase 1 UI development.
 * TODO: Replace with the space model.
 */
export interface SpaceDisplayData {
  code: string;
  modificationDate: Date;
  modifiedBy: string;
  numberOfProjects?: number;
  numberOfCollections?: number;
  description?: string;
  tags?: string[]; // TODO: Replace with proper Tag type
  spaceRights?: OpenbisRole;
}
