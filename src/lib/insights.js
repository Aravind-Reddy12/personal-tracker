// Weekly and monthly summaries, goal progress and the "patterns we noticed" list.
import {
  ACTIVITIES, bodyScore, mindScore, dayActivity, dayFood, daySleep, dayGaming, targets,
  latestWeight, workDay, workMode, isWorkMode,
} from './calc.js';
import { addDays, fmtDur, lastNDays, toMin, weekdayIndex, weekdayShort, fmtInt } from './time.js';

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export function hasAnyLog(state, d) {
  return [state.activities, state.foods, state.sleeps, state.naps || [], state.gaming, state.rests].some((l) => l.some((x) => x.date === d)) || !!state.checkins[d];
}

export function loggingStreak(state, today) {
  let n = 0;
  let d = today;
  if (!hasAnyLog(state, d)) d = addDays(d, -1); // today not logged yet does not break it
  while (n < 365 && hasAnyLog(state, d)) { n += 1; d = addDays(d, -1); }
  return n;
}

export function scoreSeries(state, today, range) {
  if (range === 'Week') {
    return lastNDays(today, 7).map((d) => ({ label: weekdayShort(d), body: bodyScore(state, d), mind: mindScore(state, d), logged: hasAnyLog(state, d) }));
  }
  return [3, 2, 1, 0].map((w) => {
    const days = lastNDays(addDays(today, -7 * w), 7);
    return { label: w === 0 ? 'This wk' : `${w}w ago`, body: Math.round(avg(days.map((d) => bodyScore(state, d)))), mind: Math.round(avg(days.map((d) => mindScore(state, d)))), logged: days.some((d) => hasAnyLog(state, d)) };
  });
}

export function summaryTiles(state, today, range) {
  const n = range === 'Week' ? 7 : 28;
  const days = lastNDays(today, n);
  const t = targets(state);
  const acts = days.flatMap((d) => dayActivity(state, d).items);
  const counts = {};
  acts.forEach((a) => { counts[a.kind] = (counts[a.kind] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, c]) => `${c}x ${k.toLowerCase()}`).join(', ');
  const foodDays = days.map((d) => dayFood(state, d).k).filter((k) => k > 0);
  const sleeps = days.map((d) => daySleep(state, d)).filter(Boolean).map((s) => s.min);
  const gaming = days.reduce((a, d) => a + dayGaming(state, d).min, 0);
  const cap = t.gaming * n;
  return [
    { l: 'Active time', v: fmtDur(acts.reduce((a, x) => a + x.min, 0)), s: top || 'Nothing logged yet' },
    { l: 'Avg calories', v: foodDays.length ? fmtInt(avg(foodDays)) : '–', s: `Target ${fmtInt(t.kcal)}` },
    { l: 'Avg sleep', v: sleeps.length ? fmtDur(avg(sleeps)) : '–', s: `Goal ${fmtDur(t.sleep)}` },
    { l: 'Gaming', v: fmtDur(gaming), s: gaming > cap ? `Over ${fmtDur(cap)} cap` : `Under ${fmtDur(cap)} cap`, warn: gaming > cap },
  ];
}

/** Plain-language patterns. Each needs a minimum amount of data before it shows. */
export function patterns(state, today) {
  const days = lastNDays(today, 28);
  const out = [];
  const t = targets(state);

  // Heavy gaming vs next-day Mind score.
  const heavy = [];
  const normal = [];
  days.slice(0, -1).forEach((d) => {
    if (!hasAnyLog(state, d)) return;
    const next = mindScore(state, addDays(d, 1));
    (dayGaming(state, d).min >= 180 ? heavy : normal).push(next);
  });
  if (heavy.length >= 2 && normal.length >= 2) {
    const diff = Math.round(avg(normal) - avg(heavy));
    if (diff >= 3) out.push({ tone: 'warn', t: `After 3h+ of gaming, your next-day Mind score drops ${diff} points.` });
  }

  // Bedtime on workout days vs rest days.
  const bedOn = [];
  const bedOff = [];
  days.slice(0, -1).forEach((d) => {
    const s = daySleep(state, addDays(d, 1));
    if (!s) return;
    let b = toMin(s.bed);
    if (b < 12 * 60) b += 1440; // after midnight counts as late
    (dayActivity(state, d).load >= 30 ? bedOn : bedOff).push(b);
  });
  if (bedOn.length >= 2 && bedOff.length >= 2) {
    const diff = Math.round(avg(bedOff) - avg(bedOn));
    if (Math.abs(diff) >= 15) out.push({ tone: 'good', t: diff > 0 ? `On workout days you go to bed ${fmtDur(diff)} earlier.` : `On workout days you go to bed ${fmtDur(-diff)} later. Try winding down after evening games.` });
  }

  // Protein.
  const prot = days.slice(-7).map((d) => dayFood(state, d)).filter((f) => f.k > 0).map((f) => f.p);
  if (prot.length >= 3) {
    const a = Math.round(avg(prot));
    if (a < t.protein * 0.8) out.push({ tone: 'warn', t: `You average ${a} g protein a day, short of your ${t.protein} g goal. Add eggs, paneer, dal or chicken.` });
  }

  // Desk breaks.
  const office = days.slice(-7).filter((d) => isWorkMode(workMode(state, d)) && state.workDays[d]);
  if (office.length >= 2) {
    const a = avg(office.map((d) => workDay(state, d).breaks));
    out.push({ tone: a >= 5 ? 'good' : 'warn', t: `You take about ${a.toFixed(1)} move breaks per work day.${a < 5 ? ' Aim for one every hour.' : ''}` });
  }

  const streak = loggingStreak(state, today);
  if (streak >= 3) out.push({ tone: 'streak', t: `${streak}-day logging streak. Keep it going.` });

  return out;
}

// ---- goals ----
export const GOAL_KINDS = {
  weight: { label: 'Reach a weight', unit: 'kg' },
  activity: { label: 'Activity per week', unit: 'times' },
  sleep: { label: 'Sleep per night', unit: 'min' },
  gaming: { label: 'Gaming cap per day', unit: 'min' },
  protein: { label: 'Protein per day', unit: 'g' },
  kcal: { label: 'Calories per day', unit: 'kcal' },
};

export function goalTitle(g) {
  switch (g.kind) {
    case 'weight': return `Reach ${g.target} kg${g.by ? ` by ${g.by}` : ''}`;
    case 'activity': return `${g.activity} ${g.target}x a week`;
    case 'sleep': return `Sleep ${fmtDur(g.target)} a night`;
    case 'gaming': return `Gaming under ${fmtDur(g.target)} a day`;
    case 'protein': return `Eat ${g.target} g protein a day`;
    case 'kcal': return `Stay near ${fmtInt(g.target)} kcal a day`;
    default: return 'Goal';
  }
}

/** { st: status text, pct: 0-100, ok: boolean | null } */
export function goalProgress(state, g, today) {
  const week = lastNDays(today, 7);
  switch (g.kind) {
    case 'weight': {
      const now = latestWeight(state, today);
      const sorted = [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
      const start = sorted.length ? sorted[0].kg : now;
      const total = Math.abs(start - g.target) || 1;
      const done = Math.abs(start - now);
      const left = Math.abs(now - g.target);
      const reached = (start >= g.target && now <= g.target) || (start <= g.target && now >= g.target);
      return { st: reached ? 'Reached' : `${left.toFixed(1)} kg to go`, pct: reached ? 100 : Math.round((done / total) * 100), ok: reached ? true : null };
    }
    case 'activity': {
      // Count this calendar week (Mon to Sun).
      const mon = addDays(today, -weekdayIndex(today));
      const n = state.activities.filter((a) => a.kind === g.activity && a.date >= mon && a.date <= today).length;
      return { st: `${n} of ${g.target} this week`, pct: Math.min(100, Math.round((n / g.target) * 100)), ok: n >= g.target ? true : null };
    }
    case 'sleep': {
      const n = week.filter((d) => (daySleep(state, d)?.min || 0) >= g.target).length;
      return { st: `${n} of 7 nights`, pct: Math.round((n / 7) * 100), ok: n >= 5 ? true : n <= 3 ? false : null };
    }
    case 'gaming': {
      const n = week.filter((d) => dayGaming(state, d).min <= g.target).length;
      return { st: `${n} of 7 days`, pct: Math.round((n / 7) * 100), ok: n >= 5 ? true : n <= 3 ? false : null };
    }
    case 'protein': {
      const p = Math.round(dayFood(state, today).p);
      return { st: `${p} g today`, pct: Math.min(100, Math.round((p / g.target) * 100)), ok: p >= g.target ? true : null };
    }
    case 'kcal': {
      const k = Math.round(dayFood(state, today).k);
      return { st: `${fmtInt(k)} today`, pct: Math.min(100, Math.round((k / g.target) * 100)), ok: k > g.target * 1.1 ? false : null };
    }
    default: return { st: '', pct: 0, ok: null };
  }
}

export const activityLetter = (kind) => (kind === 'Gym' ? 'G' : kind === 'Badminton' ? 'B' : kind === 'Walking' ? 'W' : kind[0]);
export { ACTIVITIES };
