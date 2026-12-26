// Energy balance: what the body burns, the calorie deficit from logged food, and when a target
// weight would be reached. All estimates. Pure functions of the stored data, like calc.js.
import { bmi, dayActivity, dayFood, latestWeight } from './calc.js';
import { skipsBreakfast } from './fasting.js';
import { addDays, dateKey, lastNDays, parseKey, weekdayIndex } from './time.js';

export const KCAL_PER_KG = 7700;
export const DEFICITS = [['Easy', 300], ['Steady', 400], ['Quick', 500]];
const MAIN_MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const HEALTHY_BMI = 18.5;
const DEFAULT_AGE = 30;

const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);

/** Age on `date` from a 'YYYY-MM' birth month, or null when it is not set. */
export function ageOn(birth, date) {
  if (!birth) return null;
  const [y, m] = birth.split('-').map(Number);
  const [ty, tm] = date.split('-').map(Number);
  return ty - y - (tm < m ? 1 : 0);
}

/**
 * Calories burned at rest in a day (Mifflin-St Jeor), to the nearest 10.
 * With no sex set it uses the midpoint of the male (+5) and female (-161) formulas.
 */
export function restingBurn({ kg, cm, age, sex }) {
  const s = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  return Math.round((10 * kg + 6.25 * cm - 5 * (age ?? DEFAULT_AGE) + s) / 10) * 10;
}

/** Resting burn on `date`, from your details and the weight you had then. */
export const restOn = (state, date) => restingBurn({ kg: latestWeight(state, date), cm: state.profile.heightCm, age: ageOn(state.profile.birth, date), sex: state.profile.sex });

/** Workout calories on top of resting. Logged MET calories already include about 1 kcal/kg/h of rest. */
export const netWorkout = (a, kg) => Math.max(0, a.kcal - (kg * a.min) / 60);

/** A day counts once breakfast (unless you fasted), lunch and dinner are logged, or you say it is complete. */
export function isFullDay(state, date) {
  const items = dayFood(state, date).items;
  if (!items.length) return false;
  return !!state.fullDays?.[date] || missingMeals(state, date).length === 0;
}

export function missingMeals(state, date) {
  const items = dayFood(state, date).items;
  return MAIN_MEALS.filter((m) => !items.some((f) => f.meal === m) && !(m === 'Breakfast' && skipsBreakfast(state, date)));
}

/** One day's burn, food and balance. `deficit` is negative when you ate more than you burned. */
export function dayEnergy(state, date, adjust = scaleAdjust(state, date)) {
  const kg = latestWeight(state, date);
  const rest = restOn(state, date);
  const living = Math.round(rest * 0.2);
  const workout = Math.round(dayActivity(state, date).items.reduce((a, x) => a + netWorkout(x, kg), 0));
  const burned = rest + living + workout + adjust;
  const eaten = Math.round(dayFood(state, date).k);
  return { date, rest, living, workout, adjust, burned, eaten, deficit: burned - eaten, full: isFullDay(state, date), logged: eaten > 0 };
}

export const weightGoal = (state) => state.goals.find((g) => g.kind === 'weight' && g.target > 0) || null;
export const sortedWeights = (state, upTo) => state.weights.filter((w) => !upTo || w.date <= upTo).sort((a, b) => a.date.localeCompare(b.date));

/** Lowest target weight we plan for: the bottom of the healthy BMI range. */
export const minTargetKg = (cm) => Math.ceil(HEALTHY_BMI * (cm / 100) ** 2 * 2) / 2;

/** Why no deficit is planned ('young' | 'light' | 'nogoal' | 'reached'), or null when one is. */
export function noPlanReason(state, date) {
  const age = ageOn(state.profile.birth, date);
  const kg = latestWeight(state, date);
  if (age !== null && age < 18) return 'young';
  if (bmi(kg, state.profile.heightCm) < HEALTHY_BMI) return 'light';
  const g = weightGoal(state);
  if (!g) return 'nogoal';
  return kg <= g.target ? 'reached' : null;
}

export const planDeficit = (state) => state.profile.deficit ?? 400;

/** What to eat on `date`: your own calorie goal if you set one, else burn minus the planned deficit, never below resting burn. */
export function foodTarget(state, date, e = dayEnergy(state, date)) {
  const own = state.profile.targets?.kcal;
  if (own) return own;
  return noPlanReason(state, date) ? e.burned : Math.max(e.rest, e.burned - planDeficit(state));
}

/** Averages over the full days in the `n` days before `today` (today is still going, so it is left out). */
export function recentBalance(state, today, n = 28, adjust = scaleAdjust(state, today)) {
  const full = lastNDays(addDays(today, -1), n).filter((d) => isFullDay(state, d)).map((d) => dayEnergy(state, d, adjust));
  if (!full.length) return { days: 0, inDeficit: 0, deficit: 0, eaten: 0, burned: 0 };
  return {
    days: full.length,
    inDeficit: full.filter((e) => e.deficit > 0).length,
    deficit: Math.round(avg(full.map((e) => e.deficit))),
    eaten: Math.round(avg(full.map((e) => e.eaten))),
    burned: Math.round(avg(full.map((e) => e.burned))),
  };
}

/**
 * How far the scale disagrees with the log, in kcal a day, added to your burn. Needs 3 weigh-ins over
 * 3 weeks and 10 full days of food in that time. The first week of weigh-ins is skipped, since early
 * drops are mostly water. Capped at 400 either way.
 */
export function scaleAdjust(state, today) {
  const all = sortedWeights(state, today);
  if (all.length < 3) return 0;
  const from = [addDays(all[0].date, 7), addDays(today, -42)].sort()[1];
  const w = all.filter((x) => x.date >= from);
  if (w.length < 3 || daysBetween(w[0].date, w[w.length - 1].date) < 21) return 0;
  const span = daysBetween(w[0].date, w[w.length - 1].date);
  const full = lastNDays(addDays(w[w.length - 1].date, -1), span).filter((d) => isFullDay(state, d));
  if (full.length < 10) return 0;
  const xs = w.map((p) => daysBetween(w[0].date, p.date));
  const mx = avg(xs);
  const my = avg(w.map((p) => p.kg));
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (w[i].kg - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const expected = avg(full.map((d) => dayEnergy(state, d, 0).deficit));
  const diff = -slope * KCAL_PER_KG - expected;
  return Math.round(Math.max(-400, Math.min(400, diff)) / 10) * 10;
}

/** Days to lose `kg` at `pace` kcal a day, or null when the pace is too small to say. */
export const daysToLose = (kg, pace) => (kg <= 0 ? 0 : pace < 50 ? null : Math.ceil(Math.round(kg * KCAL_PER_KG) / pace));

/** When the target weight is reached: on plan, at the pace logged so far, and if a fifth of food goes unlogged. */
export function projection(state, today, plan = planDeficit(state)) {
  const goal = weightGoal(state);
  const now = latestWeight(state, today);
  const toLose = goal ? now - goal.target : 0;
  const adjust = scaleAdjust(state, today);
  const recent = recentBalance(state, today, 28, adjust);
  const e = dayEnergy(state, today, adjust);
  // Food never goes below resting burn, so that limits how fast a plan can really go.
  const room = (recent.days >= 3 ? recent.burned : e.rest + e.living + adjust) - e.rest;
  const pace = Math.max(0, Math.min(plan, room));
  const at = (p) => { const n = daysToLose(toLose, p); return n === null ? null : { days: n, date: addDays(today, n) }; };
  const noSnacks = !state.foods.some((f) => f.meal === 'Snacks' && f.date > addDays(today, -14) && f.date <= today);
  return {
    now, target: goal?.target ?? null, toLose, pace, capped: pace < plan, recent, adjust,
    plan: at(pace),
    logged: recent.days >= 3 ? at(recent.deficit) : null,
    slipPace: Math.round(recent.deficit - recent.eaten * 0.2),
    slip: recent.days >= 5 && noSnacks && !adjust ? at(recent.deficit - recent.eaten * 0.2) : null,
  };
}

/** Your way to the target weight: first weigh-in, now, target, and how far along you are (0 to 100). Null with no target. */
export function goalProgress(state, today) {
  const goal = weightGoal(state);
  if (!goal) return null;
  const now = latestWeight(state, today);
  const start = sortedWeights(state, today)[0]?.kg ?? now;
  const span = start - goal.target;
  const pct = now <= goal.target ? 100 : span > 0 ? Math.round(Math.max(0, Math.min(1, (start - now) / span)) * 100) : 0;
  return { start, now, target: goal.target, lost: Math.round((start - now) * 10) / 10, toLose: Math.max(0, Math.round((now - goal.target) * 10) / 10), pct };
}

/** True when Today should ask for a weigh-in: it is your weigh-in day, or a week has passed. */
export function weighInDue(state, today) {
  const day = state.profile.weighDay;
  if (day === null) return false;
  const w = sortedWeights(state, today);
  const last = w.length ? daysBetween(w[w.length - 1].date, today) : Infinity;
  return last >= 7 || (weekdayIndex(today) === (day ?? 6) && last > 0);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** '2027-02-03' -> '3 Feb', with the year when it is more than 10 months from now. */
export function fmtDay(key, ref = dateKey()) {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${Math.abs(daysBetween(ref, key)) > 300 ? ` ${y}` : ''}`;
}
