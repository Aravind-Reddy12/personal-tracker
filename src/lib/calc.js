// Derived numbers: calories, BMI, Body and Mind scores, rest advice, work-day estimates.
// Everything here is a pure function of the stored data, so it is easy to test.
import { addDays, fmtClock, fmtDur, fromMin, lastNDays, toMin, weekdayIndex, spanMin } from './time.js';

// MET values (Compendium of Physical Activities, moderate effort).
export const ACTIVITIES = {
  Badminton: 5.5,
  Walking: 3.5,
  Gym: 5,
  Running: 8,
  Cricket: 5,
  Yoga: 2.5,
  Cycling: 6.8,
  Swimming: 6,
  Football: 7,
  Stretching: 2.3,
};
export const INTENSITY = { Easy: 0.8, Moderate: 1, Hard: 1.2 };

export function burnKcal(kind, min, intensity, kg) {
  const met = ACTIVITIES[kind] ?? 4;
  return Math.round(met * (INTENSITY[intensity] ?? 1) * kg * (min / 60));
}

/** Walking speed in km/h for each intensity. These speeds go with the walking MET values above. */
const WALK_KMH = { Easy: 4, Moderate: 4.8, Hard: 5.6 };

/** Distance and time for a number of steps, taking one step as 0.414 x height. All estimates. */
export function walkFromSteps(steps, heightCm, intensity) {
  const km = (steps * 0.414 * (heightCm || 170)) / 100000;
  return { km, min: Math.round((km / (WALK_KMH[intensity] ?? WALK_KMH.Moderate)) * 60) };
}

/** Training load for one activity: minutes weighted by MET and intensity. 60 min hard badminton ~ 79. */
export function activityLoad(a) {
  return a.min * (INTENSITY[a.intensity] ?? 1) * ((ACTIVITIES[a.kind] ?? 4) / 5);
}

export const HARD_DAY_LOAD = 45;

/** Mind at or above this gets the high mind look (chosen by Aravind). */
export const MIND_HIGH = 85;
/** Body below this gets the low body look. The Body ring turns orange at the same score. */
export const BODY_LOW = 60;

export const DEFAULT_TARGETS = { kcal: 2200, protein: 110, carbs: 260, fat: 70, sleep: 450, gaming: 120, water: 10 };

export function targets(state) {
  const t = { ...DEFAULT_TARGETS, ...(state.profile.targets || {}) };
  return t;
}

export function latestWeight(state, upTo) {
  const w = state.weights.filter((x) => !upTo || x.date <= upTo).sort((a, b) => a.date.localeCompare(b.date));
  return w.length ? w[w.length - 1].kg : state.profile.startKg || 70;
}

export function bmi(kg, cm) {
  if (!kg || !cm) return 0;
  return kg / ((cm / 100) * (cm / 100));
}

export function bmiBand(b) {
  if (b < 18.5) return 'Underweight';
  if (b < 25) return 'Healthy';
  if (b < 30) return 'Overweight';
  return 'Obese';
}

// ---- per-day lookups ----
export const onDay = (list, date) => list.filter((x) => x.date === date);

export function dayFood(state, date) {
  const items = onDay(state.foods, date);
  const sum = (k) => items.reduce((a, x) => a + x[k] * (x.qty ?? 1), 0);
  return { items, k: sum('k'), p: sum('p'), c: sum('c'), f: sum('f') };
}

/** One glass, in ml. */
export const GLASS_ML = 250;

/** Glasses of water on a date, office or not. Kept in workDays, where office glasses have always been saved. */
export const dayWater = (state, date) => state.workDays[date]?.water || 0;

export function dayActivity(state, date) {
  const items = onDay(state.activities, date);
  return {
    items,
    kcal: items.reduce((a, x) => a + x.kcal, 0),
    min: items.reduce((a, x) => a + x.min, 0),
    load: items.reduce((a, x) => a + activityLoad(x), 0),
  };
}

/** Sleep that ended on this date's morning ("last night" for that day). */
export function daySleep(state, date) {
  const s = onDay(state.sleeps, date);
  return s.length ? s[s.length - 1] : null;
}

export function dayGaming(state, date) {
  const items = onDay(state.gaming, date);
  const min = items.reduce((a, x) => a + x.min, 0);
  // Late: a session still running at or after 23:00, or one that crosses midnight.
  const late = items.some((x) => toMin(x.end) >= 23 * 60 || toMin(x.end) < toMin(x.start));
  return { items, min, late };
}

/** Naps logged on this date (power naps, short naps). */
export function dayNaps(state, date) {
  const items = onDay(state.naps || [], date);
  return { items, min: items.reduce((a, x) => a + x.min, 0) };
}

export const NAP_KINDS = [
  { kind: 'Power nap', min: 20, hint: '10-20 min, wakes you up fresh' },
  { kind: 'Short nap', min: 45, hint: '30-60 min' },
];

/** Name a nap by its length: up to 30 min is a power nap. */
export const napKind = (min) => (min <= 30 ? 'Power nap' : min <= 60 ? 'Short nap' : 'Long nap');

/** Minutes it usually takes to fall asleep after going to bed (set on the Sleep screen). */
export const sleepBuffer = (state) => state.profile.sleepBuffer ?? 15;

/** Minutes actually asleep: time in bed minus the time it took to fall asleep. */
export const asleepMin = (bed, wake, buffer = 0) => Math.max(0, spanMin(bed, wake) - buffer);

/**
 * Daily check-in questions, grouped into Body and Mind. `core` ones always show, the rest sit
 * under "More". `good` says which end of the 1-5 scale is the good one.
 */
export const CHECKS = [
  { k: 'Energy', g: 'Body', core: true, good: 'high' },
  { k: 'Soreness', g: 'Body', core: true, good: 'low' },
  { k: 'Back & neck', g: 'Body', good: 'low', hint: 'stiffness from sitting' },
  { k: 'Eye strain', g: 'Body', good: 'low', hint: 'tired, dry eyes' },
  { k: 'Digestion', g: 'Body', good: 'high', hint: 'light, no bloating' },
  { k: 'Hydration', g: 'Body', good: 'high', hint: 'how well you drank' },
  { k: 'Mood', g: 'Mind', core: true, good: 'high' },
  { k: 'Work stress', g: 'Mind', core: true, good: 'low', work: true },
  { k: 'Focus', g: 'Mind', good: 'high', hint: 'could concentrate' },
  { k: 'Calm', g: 'Mind', good: 'high', hint: '1 is anxious, 5 relaxed' },
  { k: 'Motivation', g: 'Mind', good: 'high', hint: 'drive to get things done' },
  { k: 'Social', g: 'Mind', good: 'high', hint: 'time with friends or family' },
];

export const isRestDay = (state, date) => onDay(state.rests, date).some((r) => r.kind === 'Full rest day');

/** Consecutive days ending at `date` with a real workout and no logged rest day. */
export function trainingStreak(state, date) {
  let n = 0;
  let d = date;
  while (n < 60 && dayActivity(state, d).load >= 30 && !isRestDay(state, d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function sleepRatio(state, date) {
  const s = daySleep(state, date);
  return s ? s.min / targets(state).sleep : null;
}

/**
 * Body score 0-100: how recovered your body is. Good sleep, energy and rest days push it up;
 * soreness, heavy training over the last 3 days and long streaks pull it down.
 */
export function bodyScore(state, date) {
  const t = targets(state);
  const s = daySleep(state, date);
  const ratio = s ? Math.min(s.min / t.sleep, 1) : 0.85;
  const ci = state.checkins[date] || {};
  let v = 40 + 40 * ratio;
  if (s?.quality) v += (s.quality - 3) * 3;
  if (ci.Energy) v += (ci.Energy - 3) * 4;
  if (ci.Soreness) v -= (ci.Soreness - 1) * 4;
  if (ci['Back & neck']) v -= (ci['Back & neck'] - 1) * 2;
  if (ci['Eye strain']) v -= (ci['Eye strain'] - 1) * 1.5;
  if (ci.Digestion) v += (ci.Digestion - 3) * 2;
  if (ci.Hydration) v += (ci.Hydration - 3) * 2;
  const nap = dayNaps(state, date).min;
  if (nap >= 10) v += Math.min(5, nap / 6);
  const load3 = [0, -1, -2].reduce((a, i) => a + dayActivity(state, addDays(date, i)).load, 0);
  v -= Math.min(20, Math.max(0, load3 - 120) / 6);
  const streak = trainingStreak(state, date);
  if (streak >= 3) v -= (streak - 2) * 4;
  const recentLoad = dayActivity(state, date).load + dayActivity(state, addDays(date, -1)).load;
  if (recentLoad >= 20) v += 6;
  else if (dayActivity(state, addDays(date, -2)).load < 20) v -= 4;
  if (isRestDay(state, date)) v += 5;
  return Math.round(clamp(v, 5, 99));
}

/**
 * Mind score 0-100: mental freshness. Sleep, mood and a workout help; gaming over your cap,
 * late-night gaming and work stress pull it down.
 */
export function mindScore(state, date) {
  const t = targets(state);
  const r = sleepRatio(state, date);
  const ci = state.checkins[date] || {};
  let v = 40 + 35 * Math.min(r ?? 0.85, 1);
  if (ci.Mood) v += (ci.Mood - 3) * 6;
  if (ci.Energy) v += (ci.Energy - 3) * 3;
  if (ci['Work stress']) v -= (ci['Work stress'] - 3) * 5;
  if (ci.Focus) v += (ci.Focus - 3) * 3;
  if (ci.Calm) v += (ci.Calm - 3) * 4;
  if (ci.Motivation) v += (ci.Motivation - 3) * 2;
  if (ci.Social) v += (ci.Social - 3) * 2;
  const nap = dayNaps(state, date).min;
  if (nap >= 10) v += Math.min(6, nap / 4);
  const g = dayGaming(state, date);
  if (g.min > t.gaming) v -= Math.min(20, (g.min - t.gaming) / 6);
  if (dayGaming(state, addDays(date, -1)).late) v -= 5;
  if (dayActivity(state, date).min >= 20) v += 5;
  return Math.round(clamp(v, 5, 99));
}

export function bodyLabel(state, date, score) {
  const load3 = [0, -1, -2].reduce((a, i) => a + dayActivity(state, addDays(date, i)).load, 0);
  if (score >= 75) return 'Fresh, ready to train';
  const ci = state.checkins[date] || {};
  if (score >= 60) return load3 >= 120 ? 'High load, recovering' : ci['Back & neck'] >= 4 ? 'Okay, stiff back and neck' : 'Doing okay';
  if (score >= 45) return 'Tired, go easy today';
  return 'Worn out, needs rest';
}

export function mindLabel(state, date, score) {
  const t = targets(state);
  const reasons = [];
  const r = sleepRatio(state, date);
  if (r !== null && r < 0.85) reasons.push('short sleep');
  if (dayGaming(state, date).min > t.gaming) reasons.push('long screen time');
  const ci = state.checkins[date] || {};
  if (ci['Work stress'] >= 4) reasons.push('work stress');
  if (ci.Mood && ci.Mood <= 2) reasons.push('low mood');
  if (ci.Calm && ci.Calm <= 2) reasons.push('feeling anxious');
  if (ci.Focus && ci.Focus <= 2) reasons.push('low focus');
  if (score >= 75) return 'Clear and calm';
  if (!reasons.length) return score >= 60 ? 'Steady' : 'A bit drained';
  const text = reasons.join(', ');
  return (score >= 60 ? 'Okay, watch: ' : 'Tired: ') + text;
}

export const LEARN_NIGHTS = 3;
const AVERAGE_NIGHTS = 14;

/** Bedtime in minutes, with times after midnight counted past 24:00 so 11:30 pm and 12:30 am compare. */
export const bedMin = (hhmm) => { const m = toMin(hhmm); return m < 12 * 60 ? m + 1440 : m; };
export const bedClock = (min) => fmtClock(fromMin(min));
/** A real night, not a daytime nap logged as sleep. */
export const isNight = (s) => !!s && s.min >= 180;

/**
 * The bedtime to beat. By default it is the average of your first two weeks of nights, rounded up to
 * the half hour, so it settles and then stays put. `at` is null until there are 3 nights to average.
 */
export function bedTarget(state) {
  const own = state.profile.streaks?.bedAt ?? null;
  const nights = state.sleeps.filter(isNight).sort((a, b) => a.date.localeCompare(b.date)).slice(0, AVERAGE_NIGHTS);
  const average = nights.length >= LEARN_NIGHTS ? Math.round(nights.reduce((a, s) => a + bedMin(s.bed), 0) / nights.length) : null;
  const auto = average === null ? null : Math.ceil(average / 30) * 30;
  return { at: own ?? auto, auto, average, own: own !== null };
}

/**
 * Usual wake time from the last 7 sleeps (default 7:00), and the bedtime that meets the sleep goal.
 * Never later than your bedtime streak's target, so the app gives one answer.
 */
export function bedtimeTarget(state, date) {
  const recent = lastNDays(date, 7).map((d) => daySleep(state, d)).filter(Boolean);
  const wake = recent.length ? recent.reduce((a, s) => a + toMin(s.wake), 0) / recent.length : 7 * 60;
  const bed = wake - targets(state).sleep - sleepBuffer(state);
  const goal = fromMin(Math.round(bed / 15) * 15);
  const streak = state.profile.streaks?.bed === false ? null : bedTarget(state).at;
  return streak !== null && streak < bedMin(goal) ? fromMin(streak) : goal;
}

/** The rest nudge on Today and Sleep: { tone: 'warn' | 'good' | 'info' | 'look', title, text }. */
export function advice(state, date) {
  const t = targets(state);
  const body = bodyScore(state, date);
  const mind = mindScore(state, date);
  const streak = trainingStreak(state, date);
  const s = daySleep(state, date);
  const ci = state.checkins[date] || {};
  const bed = bedtimeTarget(state, date);
  const bedTxt = fmtBed(bed);
  const shortSleep = s && s.min < t.sleep - 60;

  if (streak >= 3 && (shortSleep || body < 55 || ci.Soreness >= 4)) {
    const why = [`${streak} hard days in a row`];
    if (shortSleep) why.push(`only ${fmtDur(s.min)} sleep`);
    else if (ci.Soreness >= 4) why.push('high soreness');
    return { tone: 'warn', title: 'Rest day recommended tomorrow', text: `${why.join(' and ')}. Light walk only, lights out by ${bedTxt}.` };
  }
  if (mind >= MIND_HIGH && body < BODY_LOW) {
    return { tone: 'look', title: 'Sharp mind, tired body', text: `Do your hard thinking today. Keep movement to a light walk and get to bed by ${bedTxt}.` };
  }
  if (body < 45) {
    return { tone: 'warn', title: 'Take it easy today', text: `Your body score is low. Skip hard training, stretch, and get to bed by ${bedTxt}.` };
  }
  if (mind < 50) {
    const g = dayGaming(state, date).min;
    const tip = g > t.gaming ? 'Close the laptop early tonight' : 'Take a screen-free hour this evening';
    return { tone: 'warn', title: 'Your mind needs a break', text: `${tip} and aim for bed by ${bedTxt}.` };
  }
  if (shortSleep) {
    return { tone: 'info', title: 'Catch up on sleep tonight', text: `You slept ${fmtDur(s.min)}. Aim for bed by ${bedTxt}.` };
  }
  const idle = [0, -1, -2].every((i) => dayActivity(state, addDays(date, i)).load < 20);
  if (idle && body >= 60) {
    return { tone: 'good', title: 'Good day to move', text: 'No workout in 3 days and you are well rested. A game of badminton or a 30 min walk would help.' };
  }
  return { tone: 'good', title: 'You are on track', text: `Keep it steady. Bed by ${bedTxt} keeps your sleep goal.` };
}

export function fmtBed(hhmm) {
  const m = toMin(hhmm);
  const h = Math.floor(m / 60) % 12 || 12;
  const mm = m % 60;
  return mm ? `${h}:${String(mm).padStart(2, '0')}` : `${h}`;
}

// ---- work and desk time ----
export const WORK_MODES = ['Office', 'WFH', 'Off'];
/** What a single day can be switched to, over the weekly pattern. */
export const DAY_MODES = ['Office', 'WFH', 'Leave', 'Holiday'];

/** The usual mode for this weekday (from "My work week"). */
export const weekMode = (state, date) => state.work.week[weekdayIndex(date)] || 'Off';

/** This date's mode: a one-off change (like Leave or Holiday) wins over the weekly pattern. */
export function workMode(state, date) {
  return state.workDays[date]?.mode || weekMode(state, date);
}

export const isWorkMode = (mode) => mode === 'Office' || mode === 'WFH';

export const MODE_LABEL = { Office: 'Office day', WFH: 'Work from home', Off: 'Day off', Leave: 'On leave', Holiday: 'Holiday' };

/** Leave days taken in the calendar year of `date`. Holidays are not leave, so they don't count. */
export const leaveDays = (state, date) => Object.keys(state.workDays).filter((d) => d.slice(0, 4) === date.slice(0, 4) && state.workDays[d].mode === 'Leave').sort();

/**
 * Desk-time estimate for a work day, from your work hours and the move breaks you tapped.
 * Sitting = time at work so far, minus 45 min lunch once past 1:30 pm, minus 5 min per break.
 */
export function workDay(state, date, nowMin) {
  const mode = workMode(state, date);
  const start = toMin(state.work.start);
  const end = toMin(state.work.end);
  const total = spanMin(state.work.start, state.work.end);
  const log = state.workDays[date] || { breaks: [], water: 0 };
  const breaks = log.breaks || [];
  const until = nowMin === undefined ? end : Math.min(Math.max(nowMin, start), end);
  const elapsed = Math.max(0, until - start);
  const lunch = until > toMin('13:30') ? 45 : 0;
  const sitting = !isWorkMode(mode) ? 0 : Math.max(0, elapsed - lunch - breaks.length * 5);
  const hours = Math.max(1, Math.round(total / 60));
  const breaksGoal = Math.max(1, hours - 2);
  // Hour strip: 'sat' (whole hour seated), 'moved' (break taken), 'future'.
  const strip = Array.from({ length: hours }, (_, i) => {
    const from = start + i * 60;
    const to = from + 60;
    if (until <= from) return 'future';
    const moved = breaks.some((b) => toMin(b) >= from && toMin(b) < to);
    return moved ? 'moved' : 'sat';
  });
  const lastBreak = breaks.length ? toMin(breaks[breaks.length - 1]) : start;
  return { mode, sitting, breaks: breaks.length, breaksGoal, water: log.water || 0, strip, lastBreak, start, end, inHours: nowMin !== undefined && nowMin >= start && nowMin < end };
}
