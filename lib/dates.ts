/** Calendar dates are 'YYYY-MM-DD' strings, so no time zone can shift a withdrawal date by a day. */
export type IsoDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in India, whatever time zone the server runs in. */
export function today(now = new Date()): IsoDate {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

export const toDate = (date: IsoDate): Date => new Date(`${date}T00:00:00Z`);
export const toIsoDate = (date: Date): IsoDate => date.toISOString().slice(0, 10);

export const addDays = (date: IsoDate, days: number): IsoDate =>
  toIsoDate(new Date(toDate(date).getTime() + days * DAY_MS));

export const daysBetween = (from: IsoDate, to: IsoDate): number =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY_MS);

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = toDate(value);
  return !Number.isNaN(parsed.getTime()) && toIsoDate(parsed) === value;
}

export const formatDate = (date: IsoDate): string =>
  toDate(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function formatAge(dateOfBirth: IsoDate, on: IsoDate): string {
  const [birthYear, birthMonth, birthDay] = dateOfBirth.split('-').map(Number);
  const [year, month, day] = on.split('-').map(Number);
  const months = (year - birthYear) * 12 + (month - birthMonth) - (day < birthDay ? 1 : 0);
  const [count, unit] = months >= 24 ? [Math.floor(months / 12), 'year'] : [Math.max(0, months), 'month'];
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}
