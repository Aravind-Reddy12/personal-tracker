import { describe, expect, it } from 'vitest';
import { emptyState } from './store.jsx';
import { bedTarget, bedtimeTarget } from './calc.js';
import { allStreaks, reportWeeks, weekLabel, weekReport } from './streaks.js';
import { addDays } from './time.js';

const MON = '2026-12-14';
const day = (n) => addDays(MON, n);
const base = (p = {}) => {
  const s = emptyState();
  return { ...s, onboarded: true, profile: { ...s.profile, heightCm: 170, startKg: 75, birth: '1995-01', sex: 'male', ...p } };
};
const night = (n, bed, min = 460) => ({ id: `s${n}`, date: day(n), bed, wake: '07:00', min });
const walk = (n, min = 30) => ({ id: `a${n}`, date: day(n), time: '18:00', kind: 'Walking', min, intensity: 'Moderate', kcal: 130 });
const meals = (n, k) => ['Breakfast', 'Lunch', 'Dinner'].map((meal, i) => ({ id: `f${n}${i}`, date: day(n), time: '12:00', meal, n: 'x', qty: 1, k: k / 3, p: 20, c: 0, f: 0 }));
const get = (s, id, today, o) => allStreaks(s, today, o).find((x) => x.id === id);

describe('streak defaults', () => {
  it('are on for a new user with nothing logged', () => {
    const on = allStreaks(base(), day(0)).filter((s) => s.on).map((s) => s.id);
    expect(on).toEqual(['deficit', 'bed', 'workout', 'gaming', 'log']);
    allStreaks(base(), day(0)).forEach((s) => { expect(s.n).toBe(0); expect(s.next).toBeTruthy(); });
  });
  it('hides the deficit streak for under-18s and low weights', () => {
    expect(get(base({ birth: '2012-01' }), 'deficit', day(0))).toBeUndefined();
    expect(get(base({ startKg: 50 }), 'deficit', day(0))).toBeUndefined();
  });
});

describe('bedtime', () => {
  it('counts every night until there are 3, then uses the average rounded up', () => {
    const s = { ...base(), sleeps: [night(0, '23:10'), night(1, '01:30')] };
    expect(bedTarget(s).at).toBe(null);
    expect(get(s, 'bed', day(1)).n).toBe(2);
    s.sleeps = [...s.sleeps, night(2, '23:20')];
    expect(bedTarget(s)).toMatchObject({ average: 1440, at: 1440, own: false });
  });
  it('stays put after the first two weeks, ignores naps and follows your own time', () => {
    const s = { ...base(), sleeps: Array.from({ length: 14 }, (_, i) => night(i, '22:50')) };
    s.sleeps.push(night(14, '03:00'), night(15, '03:00'), { ...night(-1, '13:00', 90) });
    expect(bedTarget(s).at).toBe(23 * 60);
    s.profile.streaks = { bedAt: 24 * 60 + 15 };
    expect(bedTarget(s)).toMatchObject({ at: 1455, auto: 1380, own: true });
  });
});

describe('bedtime advice', () => {
  it('is never later than the streak target', () => {
    const s = { ...base(), sleeps: [0, 1, 2].map((n) => ({ ...night(n, '23:00'), wake: '09:00' })) };
    expect(bedtimeTarget(s, day(2))).toBe('23:00');
    s.profile.streaks = { bed: false };
    expect(bedtimeTarget(s, day(2))).toBe('01:15');
  });
});

describe('daily streaks', () => {
  const s = { ...base({ streaks: { bedAt: 1440 } }), sleeps: [night(0, '23:00'), night(1, '23:00'), night(2, '01:00'), night(3, '23:00'), night(4, '01:00'), night(5, '23:00')] };
  it('forgives the first miss of a week and resets on the second', () => {
    const b = get(s, 'bed', day(5));
    expect(b).toMatchObject({ n: 1, best: 3 });
    expect(b.kinds[day(2)]).toBe('s');
    expect(b.kinds[day(4)]).toBe('n');
  });
  it('resets at once when forgiving is off', () => {
    const strict = { ...s, profile: { ...s.profile, streaks: { bedAt: 1440, forgive: false } } };
    expect(get(strict, 'bed', day(3))).toMatchObject({ n: 1, best: 2 });
  });
  it('skips a missing day but ends after a week with nothing', () => {
    const gap = (n) => ({ ...s, sleeps: [night(0, '23:00'), night(1, '23:00'), night(1 + n, '23:00')] });
    expect(get(gap(3), 'bed', day(4)).n).toBe(3);
    expect(get(gap(9), 'bed', day(10)).n).toBe(1);
  });
});

describe('deficit streak', () => {
  it('counts full days under your burn, leaves today open and never rewards eating too little', () => {
    const s = { ...base(), foods: [...meals(0, 1700), ...meals(1, 900), ...meals(2, 1700), ...meals(3, 1700)] };
    const d = get(s, 'deficit', day(3));
    expect(d.n).toBe(2);
    expect(d.kinds).toMatchObject({ [day(0)]: 'y', [day(1)]: 'k', [day(2)]: 'y', [day(3)]: 'p' });
  });
});

describe('weekly streaks', () => {
  it('counts weeks, not days, and the running week cannot break it', () => {
    const s = { ...base(), activities: [0, 1, 3, 5, 7].map((n) => walk(n)) };
    expect(get(s, 'workout', day(8))).toMatchObject({ n: 1, done: 1 });
    expect(get(s, 'workout', day(14)).n).toBe(0);
  });
  it('follows the number of days you pick', () => {
    const s = { ...base({ streaks: { workoutDays: 2 } }), activities: [walk(0), walk(1), walk(7), walk(8), walk(9, 10)] };
    expect(get(s, 'workout', day(9))).toMatchObject({ n: 2, done: 2 });
  });
  it('allows gaming days over the cap', () => {
    const s = { ...base(), activities: [0, 1, 2, 3, 4, 5, 6].map((n) => walk(n)), gaming: [5, 6].map((n) => ({ id: `g${n}`, date: day(n), start: '18:00', end: '22:00', min: 240 })) };
    expect(get(s, 'gaming', day(6), { closed: true })).toMatchObject({ n: 1, done: 5 });
  });
});

describe('week report', () => {
  const s = { ...base(),
    sleeps: [night(0, '23:00', 480), night(1, '23:00', 480), night(2, '23:00', 480), night(7, '23:00', 480), night(8, '02:00', 280), night(9, '02:00', 280), night(10, '23:00', 480)],
    activities: [0, 1, 2, 3, 7].map((n) => walk(n)) };
  it('lists every week and names them', () => {
    expect(reportWeeks(s, day(10))).toEqual([day(0), day(7)]);
    expect(weekLabel('2026-12-14')).toBe('14 to 20 Dec');
    expect(weekLabel('2026-12-28')).toBe('28 Dec to 3 Jan');
  });
  it('judges a finished week', () => {
    const r = weekReport(s, day(0), day(10));
    expect(r).toMatchObject({ running: false, first: true });
    expect(r.goals.find((g) => g.id === 'workout')).toMatchObject({ value: '4 of 4', chip: 'Goal met', ok: true });
    expect(r.goals.find((g) => g.id === 'sleep').ok).toBe(true);
  });
  it('compares a running week and picks bedtime when late nights cost sleep', () => {
    const r = weekReport({ ...s, profile: { ...s.profile, streaks: { bedAt: 1440 } } }, day(7), day(10));
    expect(r.running).toBe(true);
    expect(r.goals.find((g) => g.id === 'workout').chip).toBe('3 to go');
    expect(r.focus.title).toBe('Be in bed by 12:00 am');
    expect(r.goals.find((g) => g.id === 'sleep').text).toContain('less a night');
  });
  it('copes with an empty app', () => {
    expect(weekReport(base(), day(0), day(2))).toMatchObject({ empty: true, focus: null, summary: 'Nothing logged this week' });
  });
});
