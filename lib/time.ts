// Demo clock: Monday 4 January 2027, 09:00 Central.
export const NOW = "2027-01-04T09:00:00-06:00";
export const NOW_MS = Date.parse(NOW);
const HOUR = 3600000;
const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Calendar-day arithmetic on YYYY-MM-DD, independent of the machine time zone. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
export function fmtDate(date: string): string {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return `${d} ${M[m - 1]} ${y}`;
}
/** Wall-clock parts in US Central, DST-aware. */
function central(ms: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function fmtMoment(ms: number): string {
  const c = central(ms);
  const wd = WD[new Date(`${c.date}T00:00:00Z`).getUTCDay()];
  return `${wd} ${fmtDate(c.date)}, ${c.time} Central`;
}
export const centralDate = (ms: number) => central(ms).date;
/** Same Central wall-clock time, N calendar days later (handles daylight-saving changes). */
export function addCalendarDays(iso: string, days: number): number {
  const c = central(Date.parse(iso));
  const [h, mi] = c.time.split(":").map(Number);
  const guess = Date.parse(`${addDays(c.date, days)}T00:00:00Z`) + (h * 60 + mi) * 60000;
  for (const off of [6, 5]) {
    const t = guess + off * HOUR;
    if (central(t).time === c.time) return t;
  }
  return guess + 6 * HOUR;
}
export const addHours = (iso: string, h: number) => Date.parse(iso) + h * HOUR;
export function left(ms: number): string {
  const h = Math.floor((ms - NOW_MS) / HOUR);
  if (h < 0) return "Overdue";
  return h < 48 ? `${h}h left` : `${Math.floor(h / 24)}d left`;
}
export function parseRange(text: string): { start: string; end: string; days: number } | null {
  const m = text.match(/(\d{1,2}) ([A-Z][a-z]+)(?: (\d{4}))? to (\d{1,2}) ([A-Z][a-z]+) (\d{4})/);
  if (!m) return null;
  const a = LONG.indexOf(m[2].toLowerCase()), b = LONG.indexOf(m[5].toLowerCase());
  if (a < 0 || b < 0) return null;
  const iso = (y: string, mo: number, d: string) => `${y}-${String(mo + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
  const start = iso(m[3] ?? m[6], a, m[1]), end = iso(m[6], b, m[4]);
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  return days >= 0 ? { start, end, days } : null;
}