import { describe, expect, it } from 'vitest';
import { emptyState } from './store.jsx';
import { isFullDay, missingMeals } from './energy.js';
import { changePlan, fastStatus, fastingBlocked, isFastDay, opensAt, planOn, skipsBreakfast, verdict, verdictText } from './fasting.js';
import { addDays, toMin } from './time.js';

const T = '2026-12-22';
const Y = addDays(T, -1);
let n = 0;
const food = (date, meal, time, k) => ({ id: `f${n += 1}`, date, time, meal, qty: 1, n: 'x', k, p: 0, c: 0, f: 0 });

/** Slept 8h 19m, ate 1,881 kcal the day before with the last meal at 22:09, 14 hours until 21:30. */
function make(fn = () => {}) {
  const s = emptyState();
  s.profile = { ...s.profile, heightCm: 164, birth: '2002-02', fasting: [{ from: '2026-12-01', hours: 14, end: 1290 }] };
  s.weights = [{ date: '2026-12-01', kg: 66 }];
  s.foods = [food(Y, 'Breakfast', '10:11', 591), food(Y, 'Lunch', '14:00', 490), food(Y, 'Dinner', '22:09', 800)];
  s.sleeps = [{ id: 's', date: T, bed: '23:06', wake: '07:40', min: 499 }];
  fn(s);
  return s;
}
const act = (kind, time) => (s) => s.activities.push({ id: 'a', date: T, time, kind, min: 70, intensity: 'Moderate', kcal: 400 });
const slept = (min) => (s) => { s.sleeps[0].min = min; };

describe('eating window', () => {
  it('opens the chosen hours after dinner', () => {
    expect(opensAt({ hours: 14, end: toMin('21:30') })).toBe(toMin('11:30'));
    expect(opensAt({ hours: 12, end: toMin('18:00') })).toBe(toMin('06:00'));
    expect(opensAt({ hours: 16, end: toMin('23:00') })).toBe(toMin('15:00'));
  });
});

describe('which days suit a fast', () => {
  it('needs sleep, enough food and no morning workout', () => {
    expect(verdict(make(), T).ok).toBe(true);
    expect(verdict(make(slept(360)), T).ok).toBe(true);
    expect(verdict(make(slept(359)), T)).toMatchObject({ ok: false, why: 'sleep' });
    expect(verdict(make((s) => { s.foods.pop(); }), T)).toMatchObject({ ok: false, why: 'food', eaten: 1081, rest: 1490 });
    expect(verdict(make(act('Badminton', '07:10')), T)).toMatchObject({ ok: false, why: 'workout' });
  });
  it('allows walks, and workouts after the window opens', () => {
    expect(verdict(make(act('Walking', '07:10')), T).ok).toBe(true);
    expect(verdict(make(act('Badminton', '20:00')), T).ok).toBe(true);
  });
  it('does not guess when sleep or food is not logged', () => {
    expect(verdict(make((s) => { s.sleeps = []; }), T)).toMatchObject({ ok: null, why: 'nosleep' });
    expect(verdict(make((s) => { s.foods = []; }), T)).toMatchObject({ ok: null, why: 'nofood' });
    expect(isFastDay(make((s) => { s.sleeps = []; }), T)).toBe(false);
  });
  it('lets your own choice win', () => {
    expect(isFastDay(make((s) => { s.fastDays = { [T]: false }; }), T)).toBe(false);
    expect(isFastDay(make((s) => { slept(200)(s); s.fastDays = { [T]: true }; }), T)).toBe(true);
  });
  it('is never on under 18 or at a low weight', () => {
    const young = make((s) => { s.profile.birth = '2010-02'; s.fastDays = { [T]: true }; });
    const light = make((s) => { s.weights[0].kg = 49; });
    [young, light].forEach((s) => {
      expect(fastingBlocked(s, T)).toBe(true);
      expect(isFastDay(s, T)).toBe(false);
      expect(fastStatus(s, T, 500)).toBe(null);
    });
  });
});

describe('skipped breakfasts', () => {
  const lunchDinner = (s) => s.foods.push(food(T, 'Lunch', '13:30', 700), food(T, 'Dinner', '21:00', 800));
  it('are not missing on a fasting day, but lunch and dinner still are', () => {
    const s = make(lunchDinner);
    expect(isFullDay(s, T)).toBe(true);
    s.foods.pop();
    expect(missingMeals(s, T)).toEqual(['Dinner']);
  });
  it('are missing when fasting is off, not suggested, or the window opens before 11:00', () => {
    expect(isFullDay(make((s) => { lunchDinner(s); s.profile.fasting = undefined; }), T)).toBe(false);
    expect(isFullDay(make((s) => { lunchDinner(s); slept(200)(s); }), T)).toBe(false);
    expect(skipsBreakfast(make((s) => { s.profile.fasting[0].hours = 12; }), T)).toBe(false);
  });
  it('keep their count when settings change later', () => {
    const s = make(lunchDinner);
    const next = addDays(T, 1);
    s.profile.fasting = changePlan(s, next, { hours: 12, end: 1290 });
    expect(planOn(s, T).hours).toBe(14);
    expect(planOn(s, next).hours).toBe(12);
    s.profile.fasting = changePlan(s, next, null);
    expect(planOn(s, next)).toBe(null);
    expect(isFullDay(s, T)).toBe(true);
    s.profile.fasting = changePlan(s, addDays(T, 5), { hours: 16, end: 1290 });
    expect(planOn(s, addDays(T, 3))).toBe(null);
    expect(planOn(s, T).hours).toBe(14);
  });
  it('are not counted for days before fasting was turned on', () => {
    const s = make(lunchDinner);
    s.profile.fasting = [];
    s.profile.fasting = changePlan(s, addDays(T, 1), { hours: 14, end: 1290 });
    expect(isFullDay(s, T)).toBe(false);
  });
});

describe('the card', () => {
  it('times the fast from the last meal', () => {
    const c = fastStatus(make(), T, toMin('09:15'));
    expect(c).toMatchObject({ phase: 'before', fasting: true, since: 666, toGo: 135, lastAt: '22:09' });
    expect(Math.round(c.pct)).toBe(83);
  });
  it('takes a meal after midnight as last night, and black coffee as nothing', () => {
    expect(fastStatus(make((s) => s.foods.push(food(T, 'Dinner', '00:30', 300))), T, 540)).toMatchObject({ phase: 'before', since: 510 });
    expect(fastStatus(make((s) => s.foods.push(food(T, 'Breakfast', '08:30', 5))), T, 540).phase).toBe('before');
    expect(fastStatus(make((s) => s.foods.push(food(T, 'Breakfast', '08:30', 300))), T, 540).phase).toBe('open');
  });
  it('looks at tomorrow only once dinner is logged or its time has passed', () => {
    const s = make((x) => x.foods.push(food(T, 'Lunch', '13:30', 600)));
    expect(fastStatus(s, T, toMin('19:00')).phase).toBe('open');
    s.foods.push(food(T, 'Dinner', '19:30', 400));
    const c = fastStatus(s, T, toMin('19:40'));
    expect(c).toMatchObject({ phase: 'ahead', date: addDays(T, 1), fasting: false, verdict: { ok: false, why: 'food' } });
    expect(verdictText(c.verdict, c.day, c.opens).title).toBe('Have breakfast tomorrow');
    s.foods.push(food(T, 'Dinner', '20:00', 600));
    expect(fastStatus(s, T, toMin('20:10')).fasting).toBe(true);
  });
});
