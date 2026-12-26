import { describe, expect, it } from 'vitest';
import { emptyState, demoState } from './store.jsx';
import { advice, asleepMin, bedtimeTarget, bmi, bmiBand, bodyScore, burnKcal, dayWater, leaveDays, mindScore, napKind, trainingStreak, walkFromSteps, workDay, workMode } from './calc.js';
import { goalProgress, patterns, scoreSeries, summaryTiles } from './insights.js';
import { FOODS, SNACK_PICKS, fillRiceCurry, foodKey, searchFoods } from './foods.js';
import { addDays, dateKey, fmtDur, spanMin } from './time.js';

const today = dateKey();

function withDays(fn) {
  const s = { ...emptyState(), onboarded: true };
  fn(s);
  return s;
}

describe('time helpers', () => {
  it('spans past midnight', () => {
    expect(spanMin('21:00', '00:10')).toBe(190);
    expect(spanMin('23:30', '07:00')).toBe(450);
  });
  it('formats durations', () => {
    expect(fmtDur(340)).toBe('5h 40m');
    expect(fmtDur(120)).toBe('2h');
    expect(fmtDur(45)).toBe('45m');
  });
});

describe('calories and BMI', () => {
  it('estimates burn from MET, intensity and weight', () => {
    // 5.5 MET x 1.2 x 70 kg x 1 h
    expect(burnKcal('Badminton', 60, 'Hard', 70)).toBe(462);
    expect(burnKcal('Walking', 30, 'Moderate', 70)).toBe(123);
  });
  it('turns steps into distance and time from height and pace', () => {
    // 5,000 steps x 0.414 x 1.70 m = 3.52 km, at 4.8 km/h
    const w = walkFromSteps(5000, 170, 'Moderate');
    expect(w.km).toBeCloseTo(3.519, 3);
    expect(w.min).toBe(44);
    expect(walkFromSteps(5000, 185, 'Moderate').min).toBeGreaterThan(w.min);
    expect(walkFromSteps(5000, 170, 'Hard').min).toBeLessThan(w.min);
    expect(walkFromSteps(0, 170, 'Moderate').min).toBe(0);
  });
  it('computes BMI and band', () => {
    expect(bmi(70.2, 175).toFixed(1)).toBe('22.9');
    expect(bmiBand(22.9)).toBe('Healthy');
    expect(bmiBand(27)).toBe('Overweight');
  });
});

describe('food search', () => {
  it('finds Indian dishes, best match first', () => {
    const r = searchFoods('dosa');
    expect(r.map((f) => f.n)).toEqual(expect.arrayContaining(['Plain dosa', 'Masala dosa', 'Rava dosa']));
    expect(searchFoods('biryani chicken')[0].n).toBe('Chicken biryani');
    expect(searchFoods('')).toEqual([]);
  });
  it('includes custom foods', () => {
    expect(searchFoods('amma', [{ n: "Amma's upma", k: 200, p: 5, c: 30, f: 6 }])[0].n).toBe("Amma's upma");
  });
});

describe('scores and rest advice', () => {
  it('good sleep and a rest day score higher than short sleep after a hard streak', () => {
    const rested = withDays((s) => {
      s.sleeps.push({ date: today, bed: '23:00', wake: '07:00', min: 480, quality: 4 });
      s.checkins[today] = { Mood: 4, Energy: 4, Soreness: 1 };
    });
    const tired = withDays((s) => {
      [0, -1, -2, -3].forEach((i) => s.activities.push({ id: String(i), date: addDays(today, i), time: '18:30', kind: 'Badminton', min: 75, intensity: 'Hard', kcal: 500 }));
      s.sleeps.push({ date: today, bed: '01:20', wake: '07:00', min: 340, quality: 2 });
      s.gaming.push({ date: today, start: '21:00', end: '00:10', min: 190 });
      s.checkins[today] = { Mood: 2, Energy: 2, Soreness: 4, 'Work stress': 4 };
    });
    expect(bodyScore(rested, today)).toBeGreaterThan(bodyScore(tired, today) + 20);
    expect(mindScore(rested, today)).toBeGreaterThan(mindScore(tired, today) + 20);
    expect(trainingStreak(tired, today)).toBe(4);
    const a = advice(tired, today);
    expect(a.tone).toBe('warn');
    expect(a.title).toBe('Rest day recommended tomorrow');
    expect(a.text).toContain('4 hard days in a row');
  });

  it('suggests moving after idle days when rested', () => {
    const s = withDays((x) => { x.sleeps.push({ date: today, bed: '23:00', wake: '07:00', min: 480 }); });
    expect(advice(s, today).title).toBe('Good day to move');
  });

  it('scores stay within 5..99 for sample data', () => {
    const s = demoState();
    scoreSeries(s, today, 'Week').forEach((p) => {
      expect(p.body).toBeGreaterThanOrEqual(5);
      expect(p.body).toBeLessThanOrEqual(99);
      expect(p.mind).toBeGreaterThanOrEqual(5);
    });
    expect(scoreSeries(s, today, 'Month')).toHaveLength(4);
    expect(patterns(s, today).length).toBeGreaterThan(0);
  });
});

describe('work day', () => {
  it('estimates sitting time and hour strip from breaks', () => {
    const s = withDays((x) => {
      x.work.week = ['Office', 'Office', 'Office', 'Office', 'Office', 'Office', 'Office'];
      x.workDays[today] = { breaks: ['10:40', '12:10'], water: 3 };
    });
    const w = workDay(s, today, 15 * 60 + 30); // 3:30 pm
    // 9:30 to 15:30 = 360 min, minus 45 lunch, minus 2 breaks x 5
    expect(w.sitting).toBe(305);
    expect(w.breaks).toBe(2);
    expect(w.strip.slice(0, 7)).toEqual(['sat', 'moved', 'moved', 'sat', 'sat', 'sat', 'future']);
  });
  it('treats a leave day as no work, over the weekly pattern', () => {
    const s = withDays((x) => { x.work.week = Array(7).fill('Office'); x.workDays[today] = { breaks: [], water: 0, mode: 'Leave' }; });
    expect(workMode(s, today)).toBe('Leave');
    expect(workMode(s, addDays(today, 1))).toBe('Office');
    expect(workDay(s, today, 15 * 60).sitting).toBe(0);
    expect(leaveDays(s, today)).toEqual([today]);
  });
  it('treats a holiday as no work, without counting it as leave', () => {
    const s = withDays((x) => { x.work.week = Array(7).fill('Office'); x.workDays[today] = { breaks: [], water: 0, mode: 'Holiday' }; });
    expect(workMode(s, today)).toBe('Holiday');
    expect(workDay(s, today, 15 * 60).sitting).toBe(0);
    expect(leaveDays(s, today)).toEqual([]);
  });
  it('keeps one water total a day, on work days and days off', () => {
    const s = withDays((x) => { x.workDays[today] = { breaks: [], water: 3, mode: 'Leave' }; });
    expect(dayWater(s, today)).toBe(3);
    expect(workDay(s, today, 12 * 60).water).toBe(3);
    expect(dayWater(s, addDays(today, -1))).toBe(0);
  });
  it('leaves water-only days out of the move break average', () => {
    const s = withDays((x) => {
      x.work.week = Array(7).fill('Office');
      [0, 1].forEach((i) => { x.workDays[addDays(today, -i)] = { breaks: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00'], water: 8 }; });
      [2, 3, 4].forEach((i) => { x.workDays[addDays(today, -i)] = { breaks: [], water: 5 }; });
    });
    expect(patterns(s, today).some((p) => p.t.includes('about 6.0 move breaks'))).toBe(true);
  });
  it('is zero on a day off', () => {
    const s = withDays((x) => { x.work.week = Array(7).fill('Off'); });
    expect(workDay(s, today, 12 * 60).sitting).toBe(0);
  });
});

describe('goals', () => {
  it('tracks weekly activity count and weight progress', () => {
    const s = withDays((x) => {
      x.activities.push({ id: 'a', date: today, time: '18:00', kind: 'Badminton', min: 60, intensity: 'Moderate', kcal: 385 });
      x.weights = [{ date: addDays(today, -20), kg: 71 }, { date: today, kg: 70 }];
    });
    expect(goalProgress(s, { kind: 'activity', activity: 'Badminton', target: 3 }, today).st).toBe('1 of 3 this week');
    const w = goalProgress(s, { kind: 'weight', target: 68 }, today);
    expect(w.st).toBe('2.0 kg to go');
    expect(w.pct).toBe(33);
  });
});

describe('naps and fall-asleep buffer', () => {
  it('names naps by length', () => {
    expect(napKind(20)).toBe('Power nap');
    expect(napKind(45)).toBe('Short nap');
    expect(napKind(90)).toBe('Long nap');
  });
  it('takes the buffer off time in bed', () => {
    expect(asleepMin('23:30', '07:00', 15)).toBe(435);
    expect(asleepMin('23:30', '07:00')).toBe(450);
  });
  it('moves the bedtime target earlier by the buffer', () => {
    const s = withDays((x) => { x.profile.sleepBuffer = 15; x.sleeps.push({ id: 'z', date: today, bed: '23:00', wake: '07:00', min: 465, buffer: 15 }); });
    // wake 7:00 - 7h30 goal - 15 min = 23:15
    expect(bedtimeTarget(s, today)).toBe('23:15');
  });
  it('a nap lifts Body and Mind a little', () => {
    const base = withDays((x) => { x.sleeps.push({ id: 'z', date: today, bed: '01:00', wake: '06:30', min: 330 }); });
    const napped = { ...base, naps: [{ id: 'n', date: today, kind: 'Power nap', start: '14:00', end: '14:20', min: 20 }] };
    expect(mindScore(napped, today)).toBeGreaterThan(mindScore(base, today));
    expect(bodyScore(napped, today)).toBeGreaterThan(bodyScore(base, today));
  });
  it('extra check-ins move the scores', () => {
    const calm = withDays((x) => { x.checkins[today] = { Calm: 5, Focus: 5 }; });
    const anxious = withDays((x) => { x.checkins[today] = { Calm: 1, Focus: 1 }; });
    expect(mindScore(calm, today)).toBeGreaterThan(mindScore(anxious, today));
  });
});

describe('insights', () => {
  it('has eight tiles with averages and comparisons', () => {
    const s = demoState(emptyState());
    const tiles = summaryTiles(s, today, 'Week');
    expect(tiles.map((x) => x.l)).toEqual(['Active time', 'Avg calories', 'Avg sleep', 'Avg bedtime', 'Gaming', 'Workouts', 'Avg mood', 'Weight']);
    expect(tiles.find((x) => x.l === 'Avg bedtime').v).toMatch(/am|pm/);
  });
  it('spots unsteady bedtimes', () => {
    const s = withDays((x) => {
      ['21:30', '01:30', '22:00', '02:00', '21:45', '01:45'].forEach((bed, i) => x.sleeps.push({ id: `s${i}`, date: addDays(today, -i), bed, wake: '07:00', min: spanMin(bed, '07:00') }));
    });
    expect(patterns(s, today).some((p) => /bedtime moves around/.test(p.t))).toBe(true);
  });
});

describe('food search', () => {
  it('forgives small typos when nothing matches exactly', () => {
    expect(searchFoods('biriyani').some((f) => /biryani/.test(f.n))).toBe(true);
    expect(searchFoods('chapathi')[0].n).toBe('Roti / chapati');
    expect(searchFoods('dosa')[0].n).toMatch(/dosa/i);
  });
});

describe('built-in food list', () => {
  it('has no food twice, and every snack pick exists', () => {
    const keys = FOODS.map((f) => foodKey(f.n));
    expect(new Set(keys).size).toBe(keys.length);
    SNACK_PICKS.forEach((n) => expect(FOODS.some((f) => f.n === n)).toBe(true));
  });
  it('finds tea and biscuits', () => {
    expect(searchFoods('normal tea')[0].n).toBe('Tea with milk (normal tea)');
    expect(searchFoods('ginger tea')[0].n).toBe('Ginger tea (adrak chai)');
    expect(searchFoods('biscuit')[0].n).toBe('Biscuits (any kind, average)');
  });
  it('shows your own version instead of the built-in one, however it was typed', () => {
    const mine = { n: 'Rice+ curry', portion: '1 serving', k: 420, p: 12, c: 0, f: 0, custom: true };
    expect(searchFoods('rice curry', [mine])).toEqual([mine]);
    expect(searchFoods('rice curry').map((f) => f.n)).toEqual(['Rice + curry']);
  });
});

describe('rice + curry with missing carbs and fat', () => {
  it('fills only the two missing values, and leaves everything else alone', () => {
    const zero = { n: 'Rice+ curry', k: 400, p: 12, c: 0, f: 0 };
    const mine = { n: 'Rice + curry', k: 450, p: 10, c: 60, f: 15 };
    const other = { n: 'Green tea', k: 2, p: 0, c: 0, f: 0 };
    const out = fillRiceCurry({ ...emptyState(), foods: [zero, mine, other], customFoods: [zero] });
    expect(out.foods).toEqual([{ ...zero, c: 70, f: 8 }, mine, other]);
    expect(out.customFoods).toEqual([{ ...zero, c: 70, f: 8 }]);
    expect(fillRiceCurry(out)).toEqual(out);
  });
});
