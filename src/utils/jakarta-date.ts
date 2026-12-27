/** Asia/Jakarta date helpers. All daily grouping uses the WIB calendar date. */

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function jakartaDateKey(date = new Date()): string {
  const parts = dateFormatter.formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function jakartaDateFromIso(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : jakartaDateKey(date);
}

export function isTodayJakarta(iso: string, now = new Date()): boolean {
  return jakartaDateFromIso(iso) === jakartaDateKey(now);
}
