import { describe, expect, it } from 'vitest';
import { emptyState } from './store.jsx';
import { ageOn, dayEnergy, daysToLose, fmtDay, foodTarget, goalProgress, isFullDay, minTargetKg, noPlanReason, projection, recentBalance, restingBurn, scaleAdjust, weighInDue } from './energy.js';
import { balanceInsights } from './insights.js';
import { addDays } from './time.js';

const T = '2026-12-26'; // a Saturday
const food = (date, meal, k) => ({ id: date + meal, date, time: '12:00', meal, qty: 1, n: 'x', k, p: 0, c: 0, f: 0 });
const eat = (s, date, k) => ['Breakfast', 'Lunch', 'Dinner'].forEach((m) => s.foods.push(food(date, m, k / 3)));

function make(fn = () => {}) {
  const s = emptyState();
  s.profile = { ...s.profile, heightCm: 164, birth: '2002-02' };
  s.weights = [{ date: addDays(T, -10), kg: 66 }];
  s.goals = [{ id: 'g', kind: 'weight', target: 64 }];
  fn(s);
  return s;
}

describe('resting burn', () => {
  it('uses Mifflin-St Jeor, and the midpoint when sex is not set', () => {
    const p = { kg: 66, cm: 164, age: 24 };
    expect(restingBurn({ ...p, sex: 'male' })).toBe(1570);
    expect(restingBurn({ ...p, sex: 'female' })).toBe(1400);
    expect(restingBurn(p)).toBe(1490);
  });
  it('gets a year older in the birth month', () => {
    expect(ageOn('2002-02', '2027-01-31')).toBe(24);
    expect(ageOn('2002-02', '2027-02-01')).toBe(25);
    expect(ageOn(undefined, T)).toBe(null);
  });
});

describe('daily balance', () => {
  it('does not count resting burn twice in workouts', () => {
    const s = make((x) => { x.activities.push({ id: 'a', date: T, kind: 'Badminton', min: 120, intensity: 'Moderate', kcal: 726 }); eat(x, T, 1386); });
    const e = dayEnergy(s, T);
    expect(e).toMatchObject({ rest: 1490, living: 298, workout: 594, burned: 2382, eaten: 1386, deficit: 996, full: true });
    expect(foodTarget(s, T)).toBe(1982);
  });
  it('never suggests eating below resting burn', () => {
    expect(foodTarget(make(), T)).toBe(1490);
  });
  it('keeps a calorie goal you set yourself', () => {
    expect(foodTarget(make((x) => { x.profile.targets = { kcal: 2000 }; }), T)).toBe(2000);
  });
  it('leaves out days with a missing meal unless marked complete', () => {
    const d = addDays(T, -1);
    const s = make((x) => { eat(x, addDays(T, -2), 1500); x.foods.push(food(d, 'Lunch', 300)); });
    expect(isFullDay(s, d)).toBe(false);
    expect(recentBalance(s, T)).toMatchObject({ days: 1, deficit: 288 });
    s.fullDays = { [d]: true };
    expect(recentBalance(s, T).days).toBe(2);
  });
});

describe('goal date', () => {
  it('projects from the latest weigh-in at the planned deficit', () => {
    const s = make((x) => { for (let i = 1; i <= 5; i += 1) { eat(x, addDays(T, -i), 1500); x.activities.push({ id: `a${i}`, date: addDays(T, -i), min: 60, kcal: 366 }); } });
    const p = projection(s, T);
    expect(p.pace).toBe(400);
    expect(p.plan.date).toBe('2027-02-03');
    s.weights.push({ date: T, kg: 65.6 });
    expect(projection(s, T).plan.date).toBe('2027-01-26');
  });
  it('slows the plan when food would drop below resting burn', () => {
    const p = projection(make(), T);
    expect(p).toMatchObject({ pace: 298, capped: true, logged: null });
  });
  it('gives no date when the pace is too small', () => {
    expect(daysToLose(2, 20)).toBe(null);
    expect(daysToLose(0, 20)).toBe(0);
  });
  it('plans no deficit for under 18s, low BMI, or a reached goal', () => {
    expect(noPlanReason(make((x) => { x.profile.birth = '2010-05'; }), T)).toBe('young');
    expect(noPlanReason(make((x) => { x.weights = [{ date: T, kg: 48 }]; }), T)).toBe('light');
    expect(noPlanReason(make((x) => { x.weights = [{ date: T, kg: 64 }]; }), T)).toBe('reached');
    expect(noPlanReason(make((x) => { x.goals = []; }), T)).toBe('nogoal');
    expect(noPlanReason(make(), T)).toBe(null);
    expect(minTargetKg(164)).toBe(50);
  });
});

describe('weigh-ins', () => {
  it('ignores the first days and waits for three weeks before adjusting', () => {
    const s = make((x) => { x.weights = [68, 67, 66].map((kg, i) => ({ date: addDays(T, i - 12), kg })); for (let i = 1; i < 12; i += 1) eat(x, addDays(T, -i), 1500); });
    expect(scaleAdjust(s, T)).toBe(0);
  });
  it('lowers the burn when the scale barely moves on a logged deficit', () => {
    const s = make((x) => {
      x.weights = [35, 28, 21, 14, 7, 0].map((i) => ({ date: addDays(T, -i), kg: 66 }));
      for (let i = 1; i <= 35; i += 1) eat(x, addDays(T, -i), 1488);
    });
    expect(scaleAdjust(s, T)).toBe(-300);
    expect(dayEnergy(s, addDays(T, -1), -300).deficit).toBe(0);
  });
  it('asks for a weigh-in on the chosen day or after a week', () => {
    const s = make((x) => { x.weights = [{ date: addDays(T, -3), kg: 66 }]; });
    expect(weighInDue(s, T)).toBe(false);
    expect(weighInDue(s, addDays(T, 1))).toBe(true); // Sunday
    expect(weighInDue(make(), T)).toBe(true);
    expect(weighInDue(make((x) => { x.profile.weighDay = null; }), T)).toBe(false);
  });
  it('shows the year only for far dates', () => {
    expect(fmtDay('2027-02-03', T)).toBe('3 Feb');
    expect(fmtDay('2028-02-03', T)).toBe('3 Feb 2028');
  });
});

describe('deficit insights', () => {
  it('averages full days, splits by workout, and ranks foods', () => {
    const s = make((x) => {
      for (let i = 1; i <= 6; i += 1) {
        eat(x, addDays(T, -i), 1488);
        if (i % 2) x.activities.push({ id: `a${i}`, date: addDays(T, -i), kind: 'Badminton', min: 60, kcal: 366 });
      }
      x.foods.push(food(T, 'Breakfast', 200)); // today is not finished, so it stays out of the averages
    });
    const b = balanceInsights(s, T, 'Week');
    expect(b).toMatchObject({ days: 6, inDeficit: 6, deficit: 450, sum: 2700, change: null, scale: null });
    expect(b.compare[0].map((c) => c.v)).toEqual([600, 300]);
    expect(b.points).toHaveLength(7);
    expect(b.points[6]).toMatchObject({ eaten: 200, full: false });
    expect(b.foods[0]).toMatchObject({ n: 'x', share: 100 });
    expect(balanceInsights(s, T, 'Month').points[0]).toMatchObject({ eaten: null, full: false });
  });
});

describe('goal progress', () => {
  const at = (...kgs) => goalProgress(make((x) => { x.weights = kgs.map((kg, i) => ({ date: addDays(T, i - 9), kg })); }), T);
  it('measures from the first weigh-in to the target', () => {
    expect(at(68, 67, 66)).toEqual({ start: 68, now: 66, target: 64, lost: 2, toLose: 2, pct: 50 });
  });
  it('stays between 0 and 100', () => {
    expect(at(66, 67)).toMatchObject({ lost: -1, toLose: 3, pct: 0 });
    expect(at(66, 63.5)).toMatchObject({ toLose: 0, pct: 100 });
    expect(at(63, 65)).toMatchObject({ toLose: 1, pct: 0 });
  });
  it('is null with no target', () => {
    expect(goalProgress(make((x) => { x.goals = []; }), T)).toBe(null);
  });
});
