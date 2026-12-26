// Streaks and the weekly report. Pure functions of the stored data, like calc.js.
// Streaks need no setup: they run on defaults, and profile.streaks only holds what the user changed.
import {
  LEARN_NIGHTS, bedClock, bedMin, bedTarget, bodyScore, dayActivity, dayFood, dayGaming, daySleep, isNight, isWorkMode, mindScore, targets, workMode,
} from './calc.js';
import { dayEnergy, fmtDay, foodTarget, missingMeals, noPlanReason, scaleAdjust } from './energy.js';
import { hasAnyLog } from './insights.js';
import { addDays, fmtDur, fmtInt, weekdayIndex } from './time.js';

export const STREAK_DEFAULTS = {
  deficit: true, bed: true, log: true, workout: true, gaming: true,
  activity: false, sleep: false, protein: false, breaks: false,
  workoutDays: 4, gamingDays: 5,
  bedAt: null, // your own bedtime in bedMin() minutes; null follows your average
  forgive: true,
};
/** A day eaten below this never counts, so a streak can't reward eating too little. */
export const MIN_KCAL = 1200;
export const BREAKS_GOAL = 5;
const WORKOUT_MIN = 20;
/** This many days in a row with nothing to count ends a daily streak. */
const MAX_GAP = 7;
const LONG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
export const mondayOf = (d) => addDays(d, -weekdayIndex(d));
export const weekDays = (monday) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

export const streakSettings = (state) => ({ ...STREAK_DEFAULTS, ...(state.profile.streaks || {}) });

/** Splits the logs by date once, so looking at every day of a long history stays quick. */
function byDay(state) {
  const lists = ['activities', 'foods', 'sleeps', 'naps', 'gaming', 'rests'];
  const maps = lists.map((k) => {
    const m = {};
    (state[k] || []).forEach((x) => { (m[x.date] = m[x.date] || []).push(x); });
    return m;
  });
  return (d) => ({ ...state, ...Object.fromEntries(lists.map((k, i) => [k, maps[i][d] || []])) });
}

function firstLog(state) {
  const dates = ['activities', 'foods', 'sleeps', 'naps', 'gaming', 'rests'].flatMap((k) => (state[k] || []).map((x) => x.date)).concat(Object.keys(state.checkins));
  return dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : null;
}

/** A deficit streak makes no sense for under-18s, at a low weight, or once the target weight is reached. */
export const deficitApplies = (state, date) => !['young', 'light', 'reached'].includes(noPlanReason(state, date));

/**
 * How each streak judges one day. `s` holds that day's logs only. `open` means the day is not over.
 * y = hit, n = missed, p = still open, k = not counted.
 */
function judges(state, today) {
  const t = targets(state);
  const adjust = scaleAdjust(state, today);
  const bed = bedTarget(state);
  return {
    deficit: (s, d, open) => {
      if (open) return 'p';
      const e = dayEnergy(s, d, adjust);
      if (!e.full || e.eaten < MIN_KCAL) return 'k';
      return e.deficit > 0 ? 'y' : 'n';
    },
    bed: (s, d, open) => {
      const n = daySleep(s, d);
      if (!isNight(n)) return open && !n ? 'p' : 'k';
      return bed.at === null || bedMin(n.bed) <= bed.at ? 'y' : 'n';
    },
    log: (s, d, open) => (hasAnyLog(s, d) ? 'y' : open ? 'p' : 'n'),
    workout: (s, d, open) => (dayActivity(s, d).min >= WORKOUT_MIN ? 'y' : open ? 'p' : 'k'),
    gaming: (s, d, open) => {
      if (dayGaming(s, d).min > t.gaming) return 'n';
      if (open) return 'p';
      return hasAnyLog(s, d) ? 'y' : 'k';
    },
    activity: () => 'k',
    sleep: (s, d, open) => {
      const n = daySleep(s, d);
      if (!isNight(n)) return open && !n ? 'p' : 'k';
      return n.min >= t.sleep ? 'y' : 'n';
    },
    protein: (s, d, open) => {
      const f = dayFood(s, d);
      if (f.p >= t.protein) return 'y';
      if (open) return 'p';
      return f.items.length ? 'n' : 'k';
    },
    breaks: (s, d, open) => {
      if (!isWorkMode(workMode(s, d))) return 'k';
      if ((s.workDays[d]?.breaks || []).length >= BREAKS_GOAL) return 'y';
      if (open) return 'p';
      return hasAnyLog(s, d) ? 'n' : 'k';
    },
  };
}

/** Walks the days in order. With `forgive`, the first miss in a week keeps the streak and is marked 's'. */
function runDaily(days, judge, forgive) {
  let cur = 0;
  let best = 0;
  let gap = 0;
  let usedWeek = null;
  const kinds = {};
  days.forEach((d) => {
    let k = judge(d);
    if (k === 'k') {
      gap += 1;
      if (gap >= MAX_GAP) cur = 0;
    } else if (k !== 'p') {
      gap = 0;
      if (k === 'y') cur += 1;
      else if (forgive && cur > 0 && usedWeek !== mondayOf(d)) { k = 's'; usedWeek = mondayOf(d); } else cur = 0;
    }
    best = Math.max(best, cur);
    kinds[d] = k;
  });
  return { n: cur, best, kinds, freeUsed: days.length > 0 && usedWeek === mondayOf(days[days.length - 1]) };
}

/** Counts weeks in a row that reached the target. The running week adds to it but can't break it. */
function runWeekly(days, count, target, closed) {
  let cur = 0;
  let best = 0;
  let done = 0;
  const last = days.length ? mondayOf(days[days.length - 1]) : null;
  const weeks = [...new Set(days.map(mondayOf))];
  weeks.forEach((w) => {
    done = weekDays(w).filter((d) => d <= days[days.length - 1]).reduce((a, d) => a + count(d), 0);
    if (done >= target) cur += 1;
    else if (w !== last || closed) cur = 0;
    best = Math.max(best, cur);
  });
  return { n: cur, best, done, target };
}

/**
 * Every streak as of `today`. `closed` treats `today` as over, for looking back at a finished week.
 * Each has: n, best, unit, weekly, kinds (by date), on (shown) and the texts for its card.
 */
export function allStreaks(state, today, { closed = false, now = today } = {}) {
  const set = streakSettings(state);
  const t = targets(state);
  const bed = bedTarget(state);
  const at = byDay(state);
  const start = firstLog(state);
  const days = [];
  if (start) for (let d = start; d <= today; d = addDays(d, 1)) days.push(d);
  const slim = Object.fromEntries(days.map((d) => [d, at(d)]));
  const judge = judges(state, now);
  const kind = (id) => (d) => judge[id](slim[d], d, !closed && d === today);
  const goal = state.goals.find((g) => g.kind === 'activity' && g.target > 0);

  const daily = (id, unit, title, short, sub) => ({ id, unit, title, short, sub, weekly: false, on: !!set[id], ...runDaily(days, kind(id), set.forgive) });
  const weekly = (id, title, short, sub, target, count) => ({
    id, unit: 'week', title, short, sub, weekly: true, on: !!set[id],
    kinds: Object.fromEntries(days.map((d) => [d, kind(id)(d)])),
    ...runWeekly(days, count || ((d) => (slim[d] && kind(id)(d) === 'y' ? 1 : 0)), target, closed),
  });

  const bedText = bed.at === null ? 'on time' : `by ${bedClock(bed.at)}`;
  const list = [
    deficitApplies(state, today) && daily('deficit', 'day', 'In a calorie deficit', 'In deficit', `Ate less than you burned, ${fmtInt(MIN_KCAL)} kcal or more`),
    daily('bed', 'night', `In bed ${bedText}`, `Bed ${bedText.replace(':00', '')}`, bed.at === null ? 'No target yet' : bed.own ? 'The time you set' : `From your average of ${bedClock(bed.average)}, rounded up`),
    weekly('workout', `Workouts, ${plural(set.workoutDays, 'day')} a week`, 'Workouts', 'Any workout counts. Rest days never break it', set.workoutDays),
    weekly('gaming', `Gaming under ${fmtDur(t.gaming)}, ${plural(set.gamingDays, 'day')} a week`, 'Gaming', 'Counted by week, with your daily cap', set.gamingDays),
    goal && weekly('activity', `${goal.activity} ${goal.target} times a week`, goal.activity, 'From your goals, counted by week', goal.target, (d) => (slim[d]?.activities || []).filter((a) => a.kind === goal.activity).length),
    daily('sleep', 'night', `Sleep ${fmtDur(t.sleep)}`, 'Sleep goal', 'From your goals'),
    daily('protein', 'day', `Eat ${t.protein} g protein`, 'Protein', 'From your goals'),
    daily('breaks', 'work day', `${BREAKS_GOAL} move breaks on work days`, 'Move breaks', 'Skips weekends, leave and holidays'),
    daily('log', 'day', 'Logging', 'Logging', 'Anything logged that day'),
  ].filter(Boolean);
  const e = start && !closed ? dayEnergy(state, today) : null;
  return list.map((s) => ({ ...s, next: closed ? '' : nextStep(s, { state, today, bed, e }) }));
}

/** One line on what keeps or grows the streak. */
function nextStep(s, { state, today, bed, e }) {
  if (s.weekly) {
    if (s.done >= s.target) return `${s.done} done this week, so it already counts.`;
    const left = 7 - weekdayIndex(today);
    const need = s.target - s.done;
    const daysOnly = s.id !== 'activity';
    // Today can still count only if it hasn't been judged yet.
    const open = left - (daysOnly && s.kinds[today] && s.kinds[today] !== 'p' ? 1 : 0);
    if (daysOnly && need > open) return `${s.done} of ${s.target} done, ${s.best ? "so this week can't reach it. A new week starts Monday" : 'and your first full week starts Monday'}.`;
    return `${s.done} of ${s.target} done this week. ${need} more by Sunday makes it ${plural(s.n + 1, 'week')}.`;
  }
  const k = s.kinds[today];
  const free = s.freeUsed && s.n > 0 ? " This week's free miss is used." : '';
  if (s.id === 'log') return k === 'y' ? `Log something tomorrow to make it ${s.n + 1}.` : `Log anything today to make it ${s.n + 1}.`;
  if (s.id === 'deficit') {
    if (!e) return 'Log breakfast, lunch and dinner to start.';
    if (e.logged && e.deficit <= 0) return `You are over what you burn today.${s.n > 0 ? ' One day over is fine.' : ''}${free}`;
    if (!e.full) return `Log ${missingMeals(state, today).join(', ').replace(/, ([^,]*)$/, ' and $1').toLowerCase()} and stay under ${fmtInt(e.burned)} kcal to make it ${s.n + 1}.${free}`;
    if (e.eaten < MIN_KCAL) return `You have eaten under ${fmtInt(MIN_KCAL)} kcal, so today won't count yet. Have a proper meal.${free}`;
    return `Today makes it ${s.n + 1} if you stay under ${fmtInt(e.burned)} kcal.${free}`;
  }
  if (s.id === 'bed') {
    if (bed.at === null) return `Every night you log counts for now. After ${LEARN_NIGHTS} nights, your target is set from your own average.`;
    if (k === 'p') return `Log last night to keep it up to date.${free}`;
    if (k === 'n') return `Last night was late. Bed by ${bedClock(bed.at)} tonight starts a new one.`;
    return `Bed by ${bedClock(bed.at)} tonight makes it ${s.n + 1}.${free}`;
  }
  if (k === 'y') return `Done for ${s.id === 'sleep' ? 'last night' : 'today'}.${free}`;
  if (k === 'p') return `${s.id === 'sleep' ? 'Log last night' : 'Reach it today'} to make it ${s.n + 1}.${free}`;
  return state.profile && s.n ? `Next one makes it ${s.n + 1}.${free}` : 'The next one starts it.';
}

// ---- weekly report ----

/** Mondays of every week with a report, oldest first. */
export function reportWeeks(state, today) {
  const start = firstLog(state);
  if (!start) return [mondayOf(today)];
  const out = [];
  for (let w = mondayOf(start); w <= today; w = addDays(w, 7)) out.push(w);
  return out;
}

export function weekLabel(monday) {
  const end = addDays(monday, 6);
  const [a, b] = [fmtDay(monday, monday), fmtDay(end, monday)];
  return monday.slice(0, 7) === end.slice(0, 7) ? `${a.split(' ')[0]} to ${b}` : `${a} to ${b}`;
}

function weekStats(state, days, today, adjust) {
  const past = days.filter((d) => d <= today);
  const nights = past.map((d) => ({ d, s: daySleep(state, d) })).filter((x) => isNight(x.s));
  const full = past.filter((d) => d < today).map((d) => dayEnergy(state, d, adjust)).filter((e) => e.full);
  return {
    past, nights, full,
    logged: past.filter((d) => hasAnyLog(state, d)),
    sleep: avg(nights.map((x) => x.s.min)),
    deficit: Math.round(avg(full.map((e) => e.deficit))),
    planned: avg(full.map((e) => e.burned - foodTarget(state, e.date, e))),
    active: past.reduce((a, d) => a + dayActivity(state, d).min, 0),
    gaming: past.reduce((a, d) => a + dayGaming(state, d).min, 0),
  };
}

/**
 * The report for the week starting on `monday`: did you meet each goal, what changed since the week
 * before, the best day, and one thing to work on. Insights has the charts; this has the verdict.
 */
export function weekReport(state, monday, today) {
  const days = weekDays(monday);
  const running = days[6] >= today;
  const t = targets(state);
  const set = streakSettings(state);
  const adjust = scaleAdjust(state, today);
  const now = weekStats(state, days, today, adjust);
  const prev = weekStats(state, weekDays(addDays(monday, -7)), today, adjust);
  const hasPrev = prev.logged.length > 0;
  const judge = judges(state, today);
  const at = byDay(state);
  const kinds = (id) => days.map((d) => (d > today ? 'f' : judge[id](at(d), d, d === today)));
  const count = (list, k) => list.filter((x) => x === k).length;
  const change = (a, b, fmt, more, less) => (Math.abs(a - b) < 5 ? 'About the same as the week before.' : `${fmt(Math.abs(a - b))} ${a > b ? more : less} than the week before.`);
  const left = days.filter((d) => d > today).length;

  const goals = [];
  const add = (id, title, value, unit, dots, status, text) => {
    const [chip, tone] = status;
    goals.push({ id, title, value, unit, dots, chip, tone, ok: tone === 'good', text });
  };
  const met = running ? 'On track' : 'Goal met';

  const sleepDots = kinds('sleep');
  const short = Math.round(t.sleep - now.sleep);
  add('sleep', 'Sleep', now.nights.length ? fmtDur(now.sleep) : '–', 'a night', sleepDots,
    !now.nights.length ? ['Not logged', 'none'] : short <= 0 ? [met, 'good'] : [`${fmtDur(short)} short`, 'warn'],
    !now.nights.length ? 'No nights logged.' : `${count(sleepDots, 'y')} of ${plural(now.nights.length, 'night')} reached ${fmtDur(t.sleep)}.${prev.nights.length ? ` ${change(now.sleep, prev.sleep, fmtDur, 'more a night', 'less a night')}` : ''}`);

  if (deficitApplies(state, today < days[6] ? today : days[6])) {
    const inDef = now.full.filter((e) => e.deficit > 0).length;
    const plan = Math.round(now.planned / 10) * 10;
    const under = Math.round(now.planned - now.deficit);
    add('deficit', 'Calorie deficit', now.full.length ? fmtInt(Math.abs(now.deficit)) : '–', now.deficit < 0 ? 'kcal a day over' : 'kcal a day', kinds('deficit'),
      !now.full.length ? ['No full day', 'none'] : under <= 25 ? [met, 'good'] : [now.deficit < 0 ? 'Over your burn' : `${fmtInt(under)} short`, 'warn'],
      !now.full.length ? 'A day counts once breakfast, lunch and dinner are logged.'
        : `${inDef} of ${plural(now.full.length, 'full day')} in deficit.${plan > 0 && now.deficit > plan + 100 ? ` Your plan needs about ${fmtInt(plan)} a day, so there is no need for more than this.` : ''}`);
  }

  const workDots = kinds('workout');
  const worked = count(workDots, 'y');
  const toGo = set.workoutDays - worked;
  const canWork = left + (workDots.includes('p') ? 1 : 0);
  const acts = state.goals.filter((g) => g.kind === 'activity' && g.target > 0).map((g) => `${g.activity} ${state.activities.filter((a) => a.kind === g.activity && now.past.includes(a.date)).length} of ${g.target}`);
  add('workout', 'Workouts', `${worked} of ${set.workoutDays}`, set.workoutDays === 1 ? 'day' : 'days', workDots,
    toGo <= 0 ? ['Goal met', 'good'] : running && toGo <= canWork ? [`${toGo} to go`, 'none'] : [`${toGo} short`, 'warn'],
    [`${fmtDur(now.active)} active in all.`, hasPrev ? change(now.active, prev.active, fmtDur, 'more', 'less') : '', acts.length ? `${acts.join(', ')}.` : ''].filter(Boolean).join(' '));

  const gameDots = kinds('gaming');
  const under = count(gameDots, 'y');
  const over = count(gameDots, 'n');
  const canGame = left + (gameDots.includes('p') ? 1 : 0);
  add('gaming', 'Gaming', fmtDur(now.gaming), 'in all', gameDots,
    under >= set.gamingDays ? ['Goal met', 'good'] : running && under + canGame >= set.gamingDays ? ['On track', 'good'] : over ? [`Over on ${plural(over, 'day')}`, 'warn'] : ['Few days logged', 'none'],
    `${plural(under, 'day')} under ${fmtDur(t.gaming)}, your goal is ${set.gamingDays}.${hasPrev && (now.gaming || prev.gaming) ? ` ${change(now.gaming, prev.gaming, fmtDur, 'more', 'less')}` : ''}`);

  const ok = goals.filter((g) => g.ok).length;
  const empty = !now.logged.length;
  const summary = empty ? 'Nothing logged this week'
    : ok === goals.length ? `All ${goals.length} goals ${running ? 'on track' : 'met'}` : `${ok} of ${goals.length} goals ${running ? 'on track' : 'met'}`;

  // Best day by Body and Mind together, among days with a night logged.
  const scored = now.nights.map(({ d, s }) => ({ d, s, body: bodyScore(state, d), mind: mindScore(state, d), act: dayActivity(state, d).min }));
  const top = scored.length >= 3 ? scored.reduce((a, b) => (b.body + b.mind > a.body + a.mind ? b : a)) : null;
  const best = top && `${LONG_DAYS[weekdayIndex(top.d)]}. Body ${top.body}, Mind ${top.mind} after ${fmtDur(top.s.min)} of sleep${top.act >= WORKOUT_MIN ? `, with ${fmtDur(top.act)} of activity` : ''}.`;

  const end = running ? today : days[6];
  const before = Object.fromEntries(allStreaks(state, addDays(monday, -1), { closed: true, now: today }).map((s) => [s.id, s.n]));
  const streaks = allStreaks(state, end, { closed: !running, now: today }).filter((s) => s.on).map((s) => {
    const was = before[s.id] || 0;
    return { id: s.id, label: s.short, now: plural(s.n, s.unit), was, note: s.n > was ? (was ? `up from ${was}` : 'started') : s.n === was ? (was ? 'same' : '') : `was ${was}` };
  });

  return {
    monday, running, empty, summary, goals, ok, total: goals.length, best, streaks,
    first: !hasPrev,
    sub: running ? (left ? `${plural(left, 'day')} still to come. The final report is ready on Monday.` : 'Today is the last day. The final report is ready tomorrow.')
      : !hasPrev ? 'Your first week, so there is nothing to compare it with.' : 'Monday to Sunday, compared with the week before.',
    focus: empty ? null : weekFocus(state, now, goals, { t, set, bed: bedTarget(state) }),
  };
}

/** The one thing most worth changing: a missed goal first, then food quality, else keep going. */
function weekFocus(state, now, goals, { t, set, bed }) {
  const missed = (id) => goals.find((g) => g.id === id)?.tone === 'warn';
  if (missed('sleep')) {
    if (bed.at !== null) {
      const late = now.nights.filter((x) => bedMin(x.s.bed) > bed.at).map((x) => x.s.min);
      const early = now.nights.filter((x) => bedMin(x.s.bed) <= bed.at).map((x) => x.s.min);
      if (late.length && early.length && avg(early) - avg(late) >= 30) {
        return { title: `Be in bed by ${bedClock(bed.at)}`, text: `You slept ${fmtDur(avg(late))} on ${late.length === 1 ? 'your late night' : `your ${late.length} late nights`}, and ${fmtDur(avg(early))} on the other${early.length === 1 ? '' : ` ${early.length}`}.` };
      }
    }
    return { title: `Go to bed ${fmtDur(Math.max(15, Math.ceil((t.sleep - now.sleep) / 15) * 15))} earlier`, text: `That gets you to your ${fmtDur(t.sleep)} goal.` };
  }
  if (missed('gaming')) return { title: `Stop gaming at ${fmtDur(t.gaming)}`, text: `Aim for ${plural(set.gamingDays, 'day')} under your cap.` };
  if (missed('workout')) return { title: 'Fit in one more workout', text: 'A 30 minute walk counts.' };
  if (missed('deficit')) return { title: 'Stay closer to your food target', text: 'Today shows how much you can still eat. One day over is fine.' };
  const rest = avg(now.full.map((e) => e.rest));
  const eaten = avg(now.full.map((e) => e.eaten));
  if (now.full.length >= 3 && eaten < rest - 100) return { title: 'Eat a little more', text: `You averaged ${fmtInt(eaten)} kcal, less than the ${fmtInt(rest)} your body burns at rest.` };
  const protein = now.logged.map((d) => dayFood(state, d)).filter((f) => f.k > 0).map((f) => f.p);
  if (protein.length >= 3 && avg(protein) < t.protein * 0.8) return { title: 'Eat more protein', text: `You averaged ${Math.round(avg(protein))} g a day against a goal of ${t.protein} g. Eggs, paneer, dal or chicken help.` };
  return { title: 'Keep doing what you are doing', text: 'No goal was clearly missed.' };
}
