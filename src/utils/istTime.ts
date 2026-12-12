const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns the current date string in IST formatted as YYYY-MM-DD.
 */
export function getISTDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Returns a human-readable IST date label (e.g., "Mon, 7 Dec 2026").
 */
export function formatISTDateDisplay(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats an existing YYYY-MM-DD IST date string nicely.
 */
export function formatISTStringPretty(istDate: string): string {
  const [y, m, d] = istDate.split('-').map(Number);
  if (!y || !m || !d) return istDate;
  const utcDate = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(utcDate);
}

/**
 * Returns the current IST clock string (e.g. "03:54:12 PM IST").
 */
export function getISTClockString(date: Date = new Date()): string {
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date) + ' IST'
  );
}

/**
 * Computes milliseconds remaining until the next 00:00:00 IST midnight.
 * IST is permanently UTC+05:30 (19,800,000 ms), with no daylight saving time.
 */
export function getMsUntilMidnightIST(now: Date = new Date()): number {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const istTimestamp = now.getTime() + IST_OFFSET_MS;
  const msSinceISTMidnight = ((istTimestamp % DAY_MS) + DAY_MS) % DAY_MS;
  return DAY_MS - msSinceISTMidnight;
}

/**
 * Formats milliseconds into HH:MM:SS for countdown displays.
 */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

/**
 * Returns the previous N IST dates ending with today (inclusive).
 */
export function getRecentISTDates(days: number, now: Date = new Date()): string[] {
  const result: string[] = [];
  const DAY_MS = 24 * 60 * 60 * 1000;
  for (let i = days - 1; i >= 0; i--) {
    result.push(getISTDateString(new Date(now.getTime() - i * DAY_MS)));
  }
  return result;
}

/**
 * Deterministic shuffle using a string seed (e.g. IST YYYY-MM-DD).
 */
export function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const random = () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
