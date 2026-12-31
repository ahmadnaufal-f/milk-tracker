import { describe, expect, it } from 'vitest';
import { summarizeWrapped } from './wrapped';

const session = (startedAt: string | Date) => ({ startedAt, volume: 90, duration: 15 });

describe('Wrapped 2026', () => {
  it('uses local calendar days and attributes a midnight crossing to its start', () => {
    const summary = summarizeWrapped([
      session(new Date(2025, 11, 31, 23, 59)),
      session(new Date(2026, 0, 1).toISOString()),
      session(new Date(2026, 0, 1, 20)),
      session(new Date(2026, 11, 31, 23, 59).toISOString()),
      session(new Date(2027, 0, 1)),
      session('invalid'),
    ], new Date(2027, 1, 1));
    expect(summary).toEqual({
      firstDay: new Date(2026, 0, 1),
      busiestDay: { date: new Date(2026, 0, 1), sessions: 2 },
      biggestMilkDay: { date: new Date(2026, 0, 1), ml: 180 },
      largestPump: { date: new Date(2026, 0, 1), ml: 90 },
      days: 2, count: 3, minutes: 45, totalMl: 270,
      monthlyMl: [180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 90],
    });
  });

  it('breaks ties by earliest local date and compares individual pumps, not daily totals', () => {
    const early = new Date(2026, 1, 5);
    const later = new Date(2026, 2, 6);
    const records = [
      session(later), session(new Date(2026, 2, 6, 12)),
      session(early), session(new Date(2026, 1, 5, 19)),
      { ...session(new Date(2026, 4, 9)), volume: 150 },
      { ...session(new Date(2026, 3, 8)), volume: 150 },
    ];
    expect(summarizeWrapped(records, new Date(2027, 0, 1))).toMatchObject({
      firstDay: early,
      busiestDay: { date: early, sessions: 2 },
      biggestMilkDay: { date: early, ml: 180 },
      largestPump: { date: new Date(2026, 3, 8), ml: 150 },
    });
  });

  it('skips future sessions and keeps valid measurements when another is missing', () => {
    expect(summarizeWrapped([
      session(new Date(2026, 6, 1)),
      { ...session(new Date(2026, 4, 1)), volume: NaN },
    ], new Date(2026, 5, 1))).toMatchObject({ count: 1, minutes: 15, totalMl: 0, biggestMilkDay: null, largestPump: null });
  });
});
