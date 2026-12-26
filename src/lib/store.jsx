// All app data lives in one object in localStorage on this device. No server, no account.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { addDays, dateKey, nowTime, spanMin } from './time.js';
import { asleepMin, burnKcal, napKind } from './calc.js';
import { FOODS, fillRiceCurry, foodKey } from './foods.js';

const KEY = 'personal-tracker:v1';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function emptyState() {
  return {
    version: 1,
    onboarded: false,
    profile: { name: '', heightCm: 175, startKg: 70, theme: 'system', targets: {}, sleepBuffer: 15, showMoreChecks: false },
    weights: [],
    activities: [],
    foods: [],
    customFoods: [],
    sleeps: [],
    naps: [],
    gaming: [],
    rests: [],
    checkins: {},
    fastDays: {}, // your own choice to fast (true) or not (false) on a day, over the app's suggestion
    fullDays: {}, // days marked complete although a main meal was skipped
    work: {
      week: ['Office', 'Office', 'Office', 'Office', 'WFH', 'Off', 'Off'],
      start: '09:30',
      end: '18:30',
      commute: '',
      toggles: { move: true, eye: true, water: true, stress: true, quietFri: false },
    },
    workDays: {},
    goals: [
      { id: uid(), kind: 'activity', activity: 'Badminton', target: 3 },
      { id: uid(), kind: 'sleep', target: 450 },
      { id: uid(), kind: 'gaming', target: 120 },
      { id: uid(), kind: 'protein', target: 110 },
    ],
    timers: { gamingStart: null, bedStart: null, napStart: null },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const saved = JSON.parse(raw);
    const base = emptyState();
    return { ...base, ...saved, profile: { ...base.profile, ...saved.profile }, work: { ...base.work, ...saved.work, toggles: { ...base.work.toggles, ...saved.work?.toggles } }, timers: { ...base.timers, ...saved.timers } };
  } catch {
    return emptyState();
  }
}

const Ctx = createContext(null);

const TARGET_KIND = { sleep: 'sleep', gaming: 'gaming', protein: 'protein', kcal: 'kcal' };

/** Keep profile.targets in step with goals, so scores use the numbers you set as goals. */
function syncTargets(s) {
  const t = { ...s.profile.targets };
  ['sleep', 'gaming', 'protein', 'kcal'].forEach((k) => { delete t[k]; });
  s.goals.forEach((g) => { if (TARGET_KIND[g.kind]) t[TARGET_KIND[g.kind]] = g.target; });
  return { ...s, profile: { ...s.profile, targets: t } };
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => fillRiceCurry(syncTargets(load())));
  const [today, setToday] = useState(dateKey());
  // The day you are looking at and logging to. Null means today; past days can be picked to fill in or fix.
  const [viewDay, setViewDay] = useState(null);
  const day = viewDay && viewDay < today ? viewDay : today;
  const dayRef = useRef(day);
  dayRef.current = day;
  // A time for something logged on a past day: now if it's today, else midday-ish default.
  const at = () => (dayRef.current === dateKey() ? nowTime() : '12:00');

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  }, [state]);

  // Roll over to a new day if the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setToday(dateKey()), 30000);
    return () => clearInterval(id);
  }, []);

  const update = useCallback((fn) => setState((s) => fn(s)), []);

  const actions = useMemo(() => ({
    update,
    setProfile: (p) => update((s) => ({ ...s, profile: { ...s.profile, ...p } })),
    finishOnboarding: ({ name, heightCm, kg, birth, sex }) => update((s) => ({
      ...s,
      onboarded: true,
      profile: { ...s.profile, name, heightCm, startKg: kg, birth, sex, tourOffer: true, firstDay: dateKey() },
      weights: [...s.weights.filter((w) => w.date !== dateKey()), { date: dateKey(), kg }],
    })),
    setWeight: (kg, date = dayRef.current) => update((s) => ({ ...s, weights: [...s.weights.filter((w) => w.date !== date), { date, kg: Math.round(kg * 10) / 10 }] })),
    removeWeight: (date) => update((s) => ({ ...s, weights: s.weights.filter((w) => w.date !== date) })),
    setFullDay: (date, on) => update((s) => {
      const fullDays = { ...s.fullDays };
      if (on) fullDays[date] = true; else delete fullDays[date];
      return { ...s, fullDays };
    }),
    setFastDay: (date, on) => update((s) => ({ ...s, fastDays: { ...s.fastDays, [date]: on } })),
    addActivity: (a) => update((s) => ({ ...s, activities: [...s.activities, { id: uid(), date: dayRef.current, time: at(), ...a }] })),
    addFood: (f) => update((s) => ({ ...s, foods: [...s.foods, { id: uid(), date: dayRef.current, time: at(), qty: 1, ...f }] })),
    setFoodQty: (id, qty) => update((s) => ({ ...s, foods: qty <= 0 ? s.foods.filter((x) => x.id !== id) : s.foods.map((x) => (x.id === id ? { ...x, qty } : x)) })),
    addFoods: (list) => update((s) => ({ ...s, foods: [...s.foods, ...list.map((f) => ({ time: at(), qty: 1, ...f, id: uid(), date: dayRef.current }))] })),
    removeFood: (id) => update((s) => ({ ...s, foods: s.foods.filter((x) => x.id !== id) })),
    addCustomFood: (f) => update((s) => ({ ...s, customFoods: [{ ...f, custom: true }, ...s.customFoods.filter((x) => foodKey(x.n) !== foodKey(f.n))] })),
    // Edit one of your own foods. `was` is its old name; past meals keep the values they were logged with.
    updateCustomFood: (was, f) => update((s) => ({ ...s, customFoods: s.customFoods.map((x) => (x.n === was ? { ...f, custom: true } : x)) })),
    removeCustomFood: (n) => update((s) => ({ ...s, customFoods: s.customFoods.filter((x) => x.n !== n) })),
    // One night per date. `buffer` is the time it took to fall asleep, so `min` is time asleep.
    addSleep: (sl) => update((s) => {
      const buffer = sl.buffer ?? s.profile.sleepBuffer ?? 15;
      return { ...s, sleeps: [...s.sleeps.filter((x) => x.date !== sl.date), { id: uid(), ...sl, buffer, min: asleepMin(sl.bed, sl.wake, buffer) }] };
    }),
    addNap: (n) => update((s) => {
      const min = n.min ?? spanMin(n.start, n.end);
      return { ...s, naps: [...(s.naps || []), { id: uid(), date: dayRef.current, kind: napKind(min), ...n, min }] };
    }),
    setDayMode: (date, mode) => update((s) => {
      const d = { ...(s.workDays[date] || { breaks: [], water: 0 }) };
      if (mode) d.mode = mode; else delete d.mode;
      return { ...s, workDays: { ...s.workDays, [date]: d } };
    }),
    setSleepQuality: (date, quality) => update((s) => ({ ...s, sleeps: s.sleeps.map((x) => (x.date === date ? { ...x, quality } : x)) })),
    addGaming: (g) => update((s) => ({ ...s, gaming: [...s.gaming, { id: uid(), date: dayRef.current, ...g, min: spanMin(g.start, g.end) }] })),
    addRest: (kind) => update((s) => ({ ...s, rests: [...s.rests, { id: uid(), date: dayRef.current, time: at(), kind }] })),
    setCheckin: (date, k, v) => update((s) => ({ ...s, checkins: { ...s.checkins, [date]: { ...s.checkins[date], [k]: v } } })),
    setViewDay,
    remove: (list, id) => update((s) => ({ ...s, [list]: s[list].filter((x) => x.id !== id) })),
    setWork: (w) => update((s) => ({ ...s, work: { ...s.work, ...w } })),
    logBreak: (date = dateKey()) => update((s) => {
      const d = s.workDays[date] || { breaks: [], water: 0 };
      return { ...s, workDays: { ...s.workDays, [date]: { ...d, breaks: [...(d.breaks || []), nowTime()] } } };
    }),
    addWater: (date = dateKey(), n = 1) => update((s) => {
      const d = s.workDays[date] || { breaks: [], water: 0 };
      return { ...s, workDays: { ...s.workDays, [date]: { ...d, water: Math.max(0, (d.water || 0) + n) } } };
    }),
    saveGoal: (g) => update((s) => syncTargets({ ...s, goals: g.id && s.goals.some((x) => x.id === g.id) ? s.goals.map((x) => (x.id === g.id ? g : x)) : [...s.goals, { ...g, id: uid() }] })),
    removeGoal: (id) => update((s) => syncTargets({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
    setTimer: (k, v) => update((s) => ({ ...s, timers: { ...s.timers, [k]: v } })),
    replaceAll: (next) => setState(fillRiceCurry(syncTargets({ ...emptyState(), ...next }))),
    reset: () => setState(syncTargets(emptyState())),
  }), [update]);

  // `today` is the day being viewed (so every screen shows and logs to it); `realToday` is the calendar date.
  const value = useMemo(() => ({ state, today: day, realToday: today, isPast: day !== today, ...actions }), [state, day, today, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

/** Two weeks of realistic sample data, so you can try every screen before logging your own. */
export function demoState(base = emptyState()) {
  const s = { ...base, onboarded: true, profile: { ...base.profile, name: base.profile.name || 'Aravind' } };
  const today = dateKey();
  const kg = 70.2;
  const pick = (n) => FOODS.find((f) => f.n === n);
  const meal = (date, m, time, names) => names.forEach((n) => { const f = pick(n); if (f) s.foods.push({ id: uid(), date, time, meal: m, qty: 1, ...f }); });
  const plan = ['Badminton', 'Gym', 'Walking', 'Badminton', null, 'Gym', 'Badminton'];
  s.activities = []; s.foods = []; s.sleeps = []; s.gaming = []; s.rests = []; s.checkins = {}; s.fullDays = {}; s.fastDays = {}; s.workDays = {}; s.naps = []; s.weights = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = addDays(today, -i);
    const kind = plan[i % 7];
    if (kind) {
      const min = kind === 'Walking' ? 40 : 60;
      const intensity = i % 3 === 0 ? 'Hard' : 'Moderate';
      s.activities.push({ id: uid(), date: d, time: kind === 'Gym' ? '07:00' : '18:30', kind, min, intensity, kcal: burnKcal(kind, min, intensity, kg) });
    } else {
      s.rests.push({ id: uid(), date: d, time: '09:00', kind: 'Full rest day' });
    }
    if (i % 2 === 0) s.activities.push({ id: uid(), date: d, time: '07:10', kind: 'Walking', min: 30, intensity: 'Easy', kcal: burnKcal('Walking', 30, 'Easy', kg) });
    const bedH = [23, 0, 23, 1, 0, 23, 1][i % 7];
    const bed = `${String(bedH).padStart(2, '0')}:${['10', '40', '30', '20', '05', '45', '20'][i % 7]}`;
    s.sleeps.push({ id: uid(), date: d, bed, wake: '07:00', min: spanMin(bed, '07:00'), quality: [3, 2, 4, 2, 3, 4, 2][i % 7] });
    meal(d, 'Breakfast', '08:30', i % 2 ? ['Idli with sambar', 'Filter coffee'] : ['Masala dosa', 'Masala chai']);
    meal(d, 'Lunch', '13:20', i % 3 === 0 ? ['Chicken biryani', 'Raita'] : ['Steamed rice', 'Sambar', 'Veg poriyal / thoran', 'Curd / dahi']);
    meal(d, 'Snacks', '17:00', ['Masala chai', 'Banana', 'Roasted chana']);
    meal(d, 'Dinner', '21:00', i % 2 ? ['Roti / chapati', 'Roti / chapati', 'Dal (toor/moong)', 'Paneer bhurji'] : ['Roti / chapati', 'Roti / chapati', 'Chicken curry']);
    const gMin = [190, 60, 120, 210, 45, 150, 90][i % 7];
    s.gaming.push({ id: uid(), date: d, start: '21:00', end: `${String(Math.floor((21 * 60 + gMin) / 60) % 24).padStart(2, '0')}:${String((21 * 60 + gMin) % 60).padStart(2, '0')}`, min: gMin });
    s.checkins[d] = { Mood: [3, 4, 3, 2, 4, 3, 3][i % 7], Energy: [3, 3, 4, 2, 3, 4, 2][i % 7], Soreness: [2, 3, 2, 4, 1, 2, 4][i % 7], 'Work stress': [3, 4, 3, 4, 2, 2, 4][i % 7] };
    s.workDays[d] = { breaks: ['10:40', '12:10', '15:20', '16:50', '17:40'].slice(0, 3 + (i % 3)), water: 4 + (i % 4) };
    if (i % 4 === 1) s.naps.push({ id: uid(), date: d, kind: 'Power nap', start: '14:10', end: '14:30', min: 20 });
    if (i % 3 === 0) s.weights.push({ date: d, kg: Math.round((kg + i * 0.09) * 10) / 10 });
  }
  // Nothing in the future for today.
  const now = nowTime();
  const notLater = (x) => x.date !== today || (x.time || x.start || '00:00') <= now;
  s.activities = s.activities.filter(notLater);
  s.foods = s.foods.filter(notLater);
  s.gaming = s.gaming.filter(notLater);
  if (s.workDays[today]) s.workDays[today].breaks = s.workDays[today].breaks.filter((b) => b <= now);
  if (!s.goals.some((g) => g.kind === 'weight')) s.goals = [{ id: uid(), kind: 'weight', target: 68, by: 'March' }, ...s.goals];
  return s;
}
