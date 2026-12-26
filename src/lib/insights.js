// Weekly and monthly summaries, goal progress and the "patterns we noticed" list.
import {
  ACTIVITIES, bodyScore, mindScore, dayActivity, dayFood, daySleep, dayGaming, targets,
  latestWeight, workDay, workMode, isWorkMode, dayNaps,
} from './calc.js';
import { KCAL_PER_KG, dayEnergy, foodTarget, isFullDay, scaleAdjust, sortedWeights } from './energy.js';
import { addDays, fmtClock, fmtDur, fromMin, lastNDays, toMin, weekdayIndex, weekdayShort, fmtInt } from './time.js';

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

/** Bedtime as minutes past noon, so 11:30 pm and 12:30 am average sensibly. */
const bedMin = (hhmm) => { const m = toMin(hhmm); return m < 12 * 60 ? m + 1440 : m; };
/** A real night's sleep, not a daytime nap that was logged as sleep. */
const isNight = (s) => s && s.min >= 180;

/** "+25m" / "-1h 5m" vs the previous period, or '' when there is nothing to compare. */
function delta(now, prev, fmt = fmtDur) {
  if (!prev || !now) return '';
  const d = now - prev;
  if (Math.abs(d) < 1) return 'same as before';
  return `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} vs before`;
}

function periodStats(state, days) {
  const acts = days.flatMap((d) => dayActivity(state, d).items);
  const sleeps = days.map((d) => daySleep(state, d)).filter(isNight);
  return {
    acts,
    active: acts.reduce((a, x) => a + x.min, 0),
    sleep: sleeps.length ? avg(sleeps.map((s) => s.min)) : 0,
    bed: sleeps.length ? avg(sleeps.map((s) => bedMin(s.bed))) : 0,
    sleeps,
  };
}

export function summaryTiles(state, today, range) {
  const n = range === 'Week' ? 7 : 28;
  const days = lastNDays(today, n);
  const prevDays = lastNDays(addDays(today, -n), n);
  const t = targets(state);
  const cur = periodStats(state, days);
  const prev = periodStats(state, prevDays);
  const acts = cur.acts;
  const naps = days.reduce((a, d) => a + dayNaps(state, d).items.length, 0);
  const sorted = [...state.weights].filter((w) => w.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  const before = sorted.filter((w) => w.date < days[0]);
  const wNow = latestWeight(state, today);
  const wThen = before.length ? before[before.length - 1].kg : sorted[0]?.kg;
  const wDiff = wThen !== undefined ? Math.round((wNow - wThen) * 10) / 10 : null;
  const sessions = acts.filter((a) => a.min >= 20).length;
  const counts = {};
  acts.forEach((a) => { counts[a.kind] = (counts[a.kind] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, c]) => `${c}x ${k.toLowerCase()}`).join(', ');
  const loggedDays = days.filter((d) => dayFood(state, d).k > 0);
  const foodDays = loggedDays.map((d) => dayFood(state, d).k);
  const adjust = scaleAdjust(state, today);
  const sleeps = days.map((d) => daySleep(state, d)).filter(isNight).map((s) => s.min);
  const gaming = days.reduce((a, d) => a + dayGaming(state, d).min, 0);
  const cap = t.gaming * n;
  const moods = days.map((d) => state.checkins[d]?.Mood).filter(Boolean);
  const stress = days.map((d) => state.checkins[d]?.['Work stress']).filter(Boolean);
  return [
    { l: 'Active time', v: fmtDur(cur.active), s: [top || 'Nothing logged yet', delta(cur.active, prev.active)].filter(Boolean).join(' · ') },
    { l: 'Avg calories', v: foodDays.length ? fmtInt(avg(foodDays)) : '–', s: `Target about ${fmtInt(avg((loggedDays.length ? loggedDays : [today]).map((d) => foodTarget(state, d, dayEnergy(state, d, adjust)))))}` },
    { l: 'Avg sleep', v: sleeps.length ? fmtDur(avg(sleeps)) : '–', s: [`Goal ${fmtDur(t.sleep)}`, naps ? `${naps} nap${naps > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '), warn: sleeps.length > 0 && avg(sleeps) < t.sleep - 30 },
    { l: 'Avg bedtime', v: cur.bed ? fmtClock(fromMin(Math.round(cur.bed))) : '–', s: cur.bed && prev.bed ? (Math.abs(cur.bed - prev.bed) < 10 ? 'Same as before' : `${fmtDur(Math.abs(cur.bed - prev.bed))} ${cur.bed > prev.bed ? 'later' : 'earlier'} than before`) : 'From your logged nights', warn: cur.bed && prev.bed && cur.bed - prev.bed >= 30 },
    { l: 'Gaming', v: fmtDur(gaming), s: gaming > cap ? `Over ${fmtDur(cap)} cap` : `Under ${fmtDur(cap)} cap`, warn: gaming > cap },
    { l: 'Workouts', v: `${sessions}`, s: sessions ? `${(sessions / (n / 7)).toFixed(1)} a week` : 'None of 20+ min yet' },
    { l: 'Avg mood', v: moods.length ? `${avg(moods).toFixed(1)} / 5` : '–', s: stress.length ? `Work stress ${avg(stress).toFixed(1)} / 5` : 'From your check-ins', warn: moods.length > 0 && avg(moods) < 2.5 },
    { l: 'Weight', v: `${wNow} kg`, s: wDiff === null || !sorted.length ? 'Log weight in Goals' : wDiff === 0 ? 'No change' : `${wDiff > 0 ? '+' : '−'}${Math.abs(wDiff)} kg this ${range === 'Week' ? 'week' : 'month'}` },
  ].map((x) => ({ ...x, s: x.s.replace(/before/g, range === 'Week' ? 'last week' : 'the 4 weeks before') }));
}

/**
 * Deficit analysis for Insights. Averages use full days only (all main meals logged) and leave out
 * today, which is still going. Comparisons look at the last 28 days, since a week is too few days to split.
 */
export function balanceInsights(state, today, range) {
  const n = range === 'Week' ? 7 : 28;
  const adjust = scaleAdjust(state, today);
  const energy = (d) => dayEnergy(state, d, adjust);
  const fullOf = (list) => list.filter((e) => e.full && e.date < today);
  const month = lastNDays(today, 28).map(energy);
  const period = month.slice(-n);
  const full = fullOf(period);
  const prev = fullOf(lastNDays(addDays(today, -n), n).map(energy));
  const mean = (list, k) => (list.length ? Math.round(avg(list.map((e) => e[k]))) : null);

  const point = (label, list) => ({ label, burned: mean(list, 'burned'), eaten: mean(list, 'eaten'), full: list.length > 0 && list.every((e) => e.full) });
  const points = range === 'Week'
    ? period.map((e) => point(weekdayShort(e.date), e.logged ? [e] : []))
    : [3, 2, 1, 0].map((w) => point(w ? `${w}w ago` : 'This wk', fullOf(month.slice(21 - w * 7, 28 - w * 7))));

  // Split the full days of the last 28 two ways. Each side needs 2 days to be worth comparing.
  const all = fullOf(month);
  const split = (a, b, test) => {
    const [yes, no] = [all.filter(test), all.filter((e) => !test(e))];
    return yes.length >= 2 && no.length >= 2 ? [{ l: a, n: yes.length, v: mean(yes, 'deficit') }, { l: b, n: no.length, v: mean(no, 'deficit') }] : null;
  };
  const compare = [
    split('Workout days', 'Rest days', (e) => dayActivity(state, e.date).min >= 20),
    split('Weekdays', 'Weekends', (e) => weekdayIndex(e.date) < 5),
  ].filter(Boolean);

  // Which foods bring most of the calories in this period.
  const byFood = {};
  let total = 0;
  period.forEach((e) => dayFood(state, e.date).items.forEach((f) => {
    const k = f.k * (f.qty ?? 1);
    total += k;
    byFood[f.n] = byFood[f.n] || { n: f.n, k: 0, times: 0 };
    byFood[f.n].k += k;
    byFood[f.n].times += 1;
  }));
  const foods = Object.values(byFood).sort((a, b) => b.k - a.k).slice(0, 4).map((f) => ({ ...f, share: Math.round((f.k / total) * 100) }));

  // What the deficit should have done to your weight, next to what the scale did.
  const sum = full.reduce((a, e) => a + e.deficit, 0);
  const inPeriod = sortedWeights(state, today).filter((w) => w.date >= period[0].date);
  const scale = inPeriod.length >= 2 ? Math.round((inPeriod[inPeriod.length - 1].kg - inPeriod[0].kg) * 10) / 10 : null;

  const deficit = mean(full, 'deficit');
  return {
    points, compare, foods, deficit, sum, scale,
    days: full.length,
    inDeficit: full.filter((e) => e.deficit > 0).length,
    change: prev.length >= 3 && full.length ? deficit - mean(prev, 'deficit') : null,
    fatKg: Math.round((sum / KCAL_PER_KG) * 100) / 100,
  };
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
    if (!isNight(s)) return;
    let b = toMin(s.bed);
    if (b < 12 * 60) b += 1440; // after midnight counts as late
    (dayActivity(state, d).load >= 30 ? bedOn : bedOff).push(b);
  });
  if (bedOn.length >= 2 && bedOff.length >= 2) {
    const diff = Math.round(avg(bedOff) - avg(bedOn));
    if (Math.abs(diff) >= 15) out.push({ tone: 'good', t: diff > 0 ? `On workout days you go to bed ${fmtDur(diff)} earlier.` : `On workout days you go to bed ${fmtDur(-diff)} later. Try winding down after evening games.` });
  }

  // Sleep vs how you felt (from check-ins, which the sleep itself doesn't decide).
  const goodNight = [];
  const shortNight = [];
  days.forEach((d) => {
    const s = daySleep(state, d);
    const e = state.checkins[d]?.Energy;
    if (!s || !e) return;
    if (s.min >= t.sleep - 15) goodNight.push(e);
    else if (s.min < t.sleep - 60) shortNight.push(e);
  });
  if (goodNight.length >= 2 && shortNight.length >= 2) {
    const diff = avg(goodNight) - avg(shortNight);
    if (diff >= 0.5) out.push({ tone: 'good', t: `You rate your energy ${diff.toFixed(1)} points higher after a full night than after a short one.` });
  }

  // Bedtime consistency.
  const beds = days.slice(-14).map((d) => daySleep(state, d)).filter(isNight).map((s) => bedMin(s.bed));
  if (beds.length >= 5) {
    const m = avg(beds);
    const sd = Math.sqrt(avg(beds.map((b) => (b - m) ** 2)));
    if (sd >= 45) out.push({ tone: 'warn', t: `Your bedtime moves around by about ${fmtDur(Math.round(sd))}. A steadier bedtime makes sleep come easier.` });
    else if (sd <= 25) out.push({ tone: 'good', t: 'Your bedtime is steady, within about half an hour most nights.' });
  }

  // Office vs WFH stress and stiffness.
  const byMode = (k, modes) => avg(days.filter((d) => modes.includes(workMode(state, d)) && state.checkins[d]?.[k]).map((d) => state.checkins[d][k]));
  const cnt = (k, modes) => days.filter((d) => modes.includes(workMode(state, d)) && state.checkins[d]?.[k]).length;
  if (cnt('Work stress', ['Office']) >= 3 && cnt('Work stress', ['WFH']) >= 2) {
    const diff = byMode('Work stress', ['Office']) - byMode('Work stress', ['WFH']);
    if (Math.abs(diff) >= 0.5) out.push({ tone: diff > 0 ? 'warn' : 'good', t: `Work stress runs ${Math.abs(diff).toFixed(1)} points ${diff > 0 ? 'higher on office days than WFH' : 'lower on office days than WFH'}.` });
  }
  if (cnt('Back & neck', ['Office', 'WFH']) >= 3 && cnt('Back & neck', ['Off', 'Leave', 'Holiday']) >= 2) {
    const diff = byMode('Back & neck', ['Office', 'WFH']) - byMode('Back & neck', ['Off', 'Leave', 'Holiday']);
    if (diff >= 0.5) out.push({ tone: 'warn', t: `Back and neck stiffness is ${diff.toFixed(1)} points higher on work days. More move breaks and a chair check could help.` });
  }

  // Late long naps.
  const lateLong = days.slice(-14).flatMap((d) => dayNaps(state, d).items).filter((x) => x.min > 45 && x.end && toMin(x.end) >= 16 * 60);
  if (lateLong.length >= 2) out.push({ tone: 'warn', t: `${lateLong.length} long naps ended after 4 pm in the last two weeks. Late naps can push your bedtime; keep them short or earlier.` });

  // Protein.
  const prot = days.slice(-7).map((d) => dayFood(state, d)).filter((f) => f.k > 0).map((f) => f.p);
  if (prot.length >= 3) {
    const a = Math.round(avg(prot));
    if (a < t.protein * 0.8) out.push({ tone: 'warn', t: `You average ${a} g protein a day, short of your ${t.protein} g goal. Add eggs, paneer, dal or chicken.` });
  }

  // Eating after short sleep.
  const eatenBy = (short) => days.slice(0, -1).filter((d) => {
    const s = daySleep(state, d);
    return isNight(s) && s.min < t.sleep - 60 === short && isFullDay(state, d);
  }).map((d) => dayFood(state, d).k);
  const [tiredEat, restedEat] = [eatenBy(true), eatenBy(false)];
  if (tiredEat.length >= 3 && restedEat.length >= 3) {
    const diff = Math.round(avg(tiredEat) - avg(restedEat));
    if (diff >= 150) out.push({ tone: 'warn', t: `After short sleep you eat about ${fmtInt(diff)} kcal more that day. An earlier night helps your deficit too.` });
  }

  // Desk breaks, over work days with any logged (a day can hold only water).
  const office = days.slice(-7).filter((d) => isWorkMode(workMode(state, d)) && state.workDays[d]?.breaks?.length);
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
