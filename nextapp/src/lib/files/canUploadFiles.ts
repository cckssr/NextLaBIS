/**
 * Whether the page of an object or a collection offers to add files. openBIS 7
 * demands both rights: to change the entity, and to create datasets there.
 */
export const canUploadFiles = (
  { frozenForFiles }: { frozenForFiles?: boolean },
  canEdit: boolean,
  mayCreateDatasets: boolean,
): boolean => canEdit && mayCreateDatasets && !frozenForFiles;
