/**
 * A quoted "contains" pattern for ilike inside a PostgREST or() filter.
 * LIKE wildcards are escaped first, then the PostgREST quoting is added.
 * PostgREST reads * as a wildcard with no escape, so a typed * is sent
 * as _, which matches any one character.
 */
export function ilikeContains(raw: string): string {
  const like = raw.replace(/[\\%_]/g, (ch) => `\\${ch}`).replace(/\*/g, "_");
  return `"${`%${like}%`.replace(/[\\"]/g, (ch) => `\\${ch}`)}"`;
}
