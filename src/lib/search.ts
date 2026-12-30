/**
 * One quoted "contains" condition for a PostgREST or() filter.
 * PostgREST turns * into % in like/ilike with no escape, so a term
 * holding * is matched as an escaped regular expression instead.
 */
export function searchCondition(column: string, raw: string): string {
  const [operator, pattern] = raw.includes("*")
    ? ["imatch", raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")]
    : ["ilike", `%${raw.replace(/[\\%_]/g, "\\$&")}%`];
  return `${column}.${operator}."${pattern.replace(/[\\"]/g, "\\$&")}"`;
}
