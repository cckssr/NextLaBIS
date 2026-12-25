/** E.g. "1 field", "2 fields". */
export function countLabel(
  n: number,
  singular: string,
  plural: string,
): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
