import { startOfDay } from 'date-fns';
import type { PumpingSession } from '@/services/storage';

export const wrappedYear = 2026;
export const yearStart = new Date(wrappedYear, 0, 1);
export const yearEnd = new Date(wrappedYear + 1, 0, 1);

export function summarizeWrapped(sessions: PumpingSession[], now = new Date()) {
  const days = new Map<number, { sessions: number; ml: number }>();
  let firstDay: Date | null = null;
  let busiestDay: { date: Date; sessions: number } | null = null;
  let biggestMilkDay: { date: Date; ml: number } | null = null;
  let largestPump: { date: Date; ml: number } | null = null;
  const monthlyMl = Array<number>(12).fill(0);
  let count = 0;
  let minutes = 0;

  for (const session of sessions) {
    const start = new Date(session.startedAt);
    if (!(start >= yearStart && start < yearEnd && start <= now)) continue;

    count++;
    const date = startOfDay(start);
    if (!firstDay || date < firstDay) firstDay = date;
    const day = days.get(date.getTime()) ?? { sessions: 0, ml: 0 };
    day.sessions++;
    days.set(date.getTime(), day);
    if (!busiestDay || day.sessions > busiestDay.sessions ||
        (day.sessions === busiestDay.sessions && date < busiestDay.date)) {
      busiestDay = { date, sessions: day.sessions };
    }

    if (Number.isFinite(session.duration) && session.duration > 0) minutes += session.duration;
    const ml = session.volume;
    if (Number.isFinite(ml) && ml > 0) {
      monthlyMl[start.getMonth()] += ml;
      day.ml += ml;
      if (!biggestMilkDay || day.ml > biggestMilkDay.ml ||
          (day.ml === biggestMilkDay.ml && date < biggestMilkDay.date)) {
        biggestMilkDay = { date, ml: day.ml };
      }
      if (!largestPump || ml > largestPump.ml || (ml === largestPump.ml && date < largestPump.date)) {
        largestPump = { date, ml };
      }
    }
  }

  return {
    count,
    days: days.size,
    firstDay,
    busiestDay,
    biggestMilkDay,
    largestPump,
    minutes,
    monthlyMl,
    totalMl: monthlyMl.reduce((sum, ml) => sum + ml, 0),
  };
}
