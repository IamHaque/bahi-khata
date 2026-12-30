/** The calendar day ("2026-10-17") of an instant in the browser's time zone. */
export function localDay(when: string | Date): string {
  const date = new Date(when);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
