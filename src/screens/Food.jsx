import { foodTarget } from '../lib/energy.js';
import { skipsBreakfast } from '../lib/fasting.js';
import { useMemo, useRef, useState } from 'react';
import { uid, useStore } from '../lib/store.jsx';
import { GLASS_ML, dayFood, dayWater, targets } from '../lib/calc.js';
import { FOODS, SNACK_PICKS, foodKey, searchFoods } from '../lib/foods.js';
import { addDays, fmtInt, nowTime, toMin, weekdayShort } from '../lib/time.js';
import { FastingCard, TryFasting } from './Fasting.jsx';
import { CardTitle, Bar, DayBar, Header, Icon, Sheet, Toggle, useToast } from '../ui.jsx';

const MEALS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
// When a meal is logged later (or on a past day), it is timed at its usual hour, so the day's log stays in order.
const MEAL_TIME = { Breakfast: '08:30', Lunch: '13:30', Snacks: '17:00', Dinner: '20:30' };

function mealForNow() {
  const m = toMin(nowTime());
  if (m < 11 * 60) return 'Breakfast';
  if (m < 16 * 60) return 'Lunch';
  if (m < 19 * 60 + 30) return 'Snacks';
  return 'Dinner';
}

const macrosMissing = (f) => !f.p && !f.c && !f.f;
const kcalOf = (list) => list.reduce((a, f) => a + f.k * (f.qty ?? 1), 0);
const blank = (n = '') => ({ n, portion: '1 serving', k: '', p: '', c: '', f: '', keep: true });

export default function Food() {
  const { state, today, isPast, addFood, addFoods, removeFood, setFoodQty, addWater, setProfile, addCustomFood, updateCustomFood, removeCustomFood } = useStore();
  const toast = useToast();
  const searchRef = useRef(null);
  const [q, setQ] = useState('');
  const [meal, setMeal] = useState(() => (isPast || (mealForNow() === 'Breakfast' && skipsBreakfast(state, today)) ? 'Lunch' : mealForNow()));
  const [custom, setCustom] = useState(null); // { ...food fields, was?: old name when editing, keep: save to the food list }
  const [editWater, setEditWater] = useState(false);
  const [mine, setMine] = useState(false);
  const t = { ...targets(state), kcal: foodTarget(state, today) };
  const day = dayFood(state, today);
  const results = searchFoods(q, state.customFoods).slice(0, 15);
  const over = day.k > t.kcal;
  const water = dayWater(state, today);
  const setWaterTarget = (n) => setProfile({ targets: { ...state.profile.targets, water: Math.max(1, Math.min(20, n)) } });
  const fasted = (m) => m === 'Breakfast' && skipsBreakfast(state, today);
  const mealItems = (m) => day.items.filter((f) => f.meal === m);

  // Freshest values for a food: your edited version, then the built-in list, then what was logged.
  const lookup = (f) => state.customFoods.find((x) => foodKey(x.n) === foodKey(f.n)) || FOODS.find((x) => foodKey(x.n) === foodKey(f.n)) || f;

  // What you usually eat at this meal (last 30 days), most frequent first.
  const usual = useMemo(() => {
    const from = addDays(today, -30);
    const counts = new Map();
    state.foods.filter((f) => f.date >= from && f.date <= today).forEach((f) => {
      const c = counts.get(foodKey(f.n)) || { f, n: 0, atMeal: 0, last: '' };
      c.n += 1;
      if (f.meal === meal) c.atMeal += 1;
      if (f.date >= c.last) { c.last = f.date; c.f = f; }
      counts.set(foodKey(f.n), c);
    });
    const ranked = [...counts.values()]
      .sort((a, b) => b.atMeal - a.atMeal || b.n - a.n || b.last.localeCompare(a.last))
      .slice(0, 6)
      .map((c) => ({ ...lookup(c.f), atMeal: c.atMeal }));
    if (meal !== 'Snacks') return ranked;
    // Lunch and dinner dishes are no help under Snacks: fill up with tea and biscuits instead.
    const had = ranked.filter((f) => f.atMeal);
    const picks = SNACK_PICKS.filter((n) => !had.some((f) => foodKey(f.n) === foodKey(n))).map((n) => ({ ...lookup({ n }), atMeal: 0 }));
    return [...had, ...picks].slice(0, 6);
  }, [state.foods, state.customFoods, meal, today]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last earlier day with something logged at this meal, to repeat it in one tap.
  const repeat = useMemo(() => {
    for (let i = 1; i <= 14; i += 1) {
      const d = addDays(today, -i);
      const items = state.foods.filter((f) => f.date === d && f.meal === meal);
      if (items.length) return { d, items, label: i === 1 ? 'yesterday' : weekdayShort(d) };
    }
    return null;
  }, [state.foods, meal, today]);

  const timeFor = (m) => (!isPast && mealForNow() === m ? nowTime() : MEAL_TIME[m]);

  function add(f, m = meal) {
    const { id: _i, date: _d, time: _t, qty: _q, meal: _m, custom: _c, atMeal: _a, ...food } = f;
    const id = uid();
    addFood({ ...food, id, meal: m, time: timeFor(m) });
    toast({ title: `Added to ${m.toLowerCase()}`, text: `${f.n}, ${f.k} kcal`, icon: 'food', key: 'food', action: { label: 'Undo', run: () => removeFood(id) } });
  }

  function repeatMeal() {
    addFoods(repeat.items.map(({ id: _i, date: _d, ...f }) => ({ ...f, meal, time: timeFor(meal) })));
    toast({ title: `Repeated ${repeat.label}'s ${meal.toLowerCase()}`, text: `${repeat.items.length} item${repeat.items.length > 1 ? 's' : ''}, ${fmtInt(kcalOf(repeat.items))} kcal`, icon: 'food', key: 'food' });
  }

  function pickMeal(m) {
    setMeal(m);
    searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function saveCustom() {
    const f = { n: custom.n.trim(), portion: custom.portion || '1 serving', k: +custom.k || 0, p: +custom.p || 0, c: +custom.c || 0, f: +custom.f || 0 };
    if (custom.was !== undefined) {
      updateCustomFood(custom.was, f);
      toast({ title: 'Food updated', text: 'New values apply from now on', icon: 'food' });
    } else {
      if (custom.keep) addCustomFood(f);
      add(f);
      setQ('');
    }
    setCustom(null);
  }

  const showList = q ? results : usual;

  return (
    <div className="page">
      <Header eyebrow="Food" title="Calories & meals" />
      <DayBar />

      <div className="card stack">
        <div className="between">
          <p className="big" style={{ fontSize: 30 }}>{fmtInt(day.k)} <span className="unit" style={{ fontSize: 14 }}>of {fmtInt(t.kcal)} kcal</span></p>
          <span style={{ fontSize: 13, fontWeight: 600, color: over ? 'var(--warnInk)' : 'var(--accInk)' }}>{over ? `${fmtInt(day.k - t.kcal)} kcal over` : `${fmtInt(t.kcal - day.k)} kcal left`}</span>
        </div>
        <Bar lg pct={(day.k / t.kcal) * 100} color={over ? 'var(--warn)' : undefined} />
        <div className="grid3">
          {[['Protein', day.p, t.protein], ['Carbs', day.c, t.carbs], ['Fat', day.f, t.fat]].map(([l, v, goal]) => (
            <div key={l} className="stack" style={{ gap: 4 }}>
              <p className="lbl sm">{l}</p>
              <p style={{ fontSize: 15, fontWeight: 700 }}>{Math.round(v)} <span style={{ fontWeight: 500, color: 'var(--mut)' }}>/ {goal} g</span></p>
              <Bar pct={(v / goal) * 100} color={l === 'Protein' ? undefined : v > goal ? 'var(--warn)' : 'var(--mut2)'} />
            </div>
          ))}
        </div>
        {day.k > 0 && day.p < t.protein * 0.6 && !over && (
          <p className="sub">{Math.round(t.protein - day.p)} g protein to go. Eggs, paneer, dal, curd or chicken help.</p>
        )}
      </div>

      <FastingCard />

      <div className="card stack" data-tour="food">
        <div className="between" style={{ alignItems: 'center' }}>
          <CardTitle icon="drop">Water</CardTitle>
          <button type="button" className="link" aria-expanded={editWater} onClick={() => setEditWater(!editWater)} style={{ minHeight: 44, margin: '-10px 0' }}>{editWater ? 'Done' : 'Change target'}</button>
        </div>
        <div className="between">
          <p className="big" style={{ fontSize: 30 }}>{water} <span className="unit" style={{ fontSize: 14 }}>of {t.water} glasses</span></p>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--watInk)' }}>{+((water * GLASS_ML) / 1000).toFixed(2)} L</span>
        </div>
        <div className="glasses" role="img" aria-label={`${water} of ${t.water} glasses of water`}>
          {Array.from({ length: Math.max(t.water, water) }, (_, i) => <span key={i} className={i < water ? 'on' : undefined} />)}
        </div>
        <div className="row">
          <button type="button" className="minus" aria-label="Remove a glass of water" disabled={!water} onClick={() => addWater(today, -1)}>−</button>
          <button type="button" className="btn wat" onClick={() => addWater(today)}>+ Glass of water</button>
        </div>
        {editWater && (
          <div className="between" style={{ alignItems: 'center', borderTop: '1px solid var(--line)', paddingTop: 12 }}>
            <div><p style={{ fontSize: 14, fontWeight: 600 }}>Daily target</p><p className="sub">1 glass is {GLASS_ML} ml</p></div>
            <div className="stepper" style={{ width: 132 }}>
              <button type="button" aria-label="Lower water target" disabled={t.water <= 1} onClick={() => setWaterTarget(t.water - 1)}>−</button>
              <span>{t.water}</span>
              <button type="button" aria-label="Raise water target" disabled={t.water >= 20} onClick={() => setWaterTarget(t.water + 1)}>+</button>
            </div>
          </div>
        )}
      </div>

      <div className="card stack" data-tour="food" style={{ padding: '12px 16px', gap: 10 }}>
        <div className="grid7" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
          {MEALS.map((m) => {
            const k = kcalOf(mealItems(m));
            return (
              <button key={m} type="button" className={`seg${meal === m ? ' on' : ''}`} aria-pressed={meal === m} onClick={() => setMeal(m)} style={{ height: 46, fontSize: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, padding: 0 }}>
                {m}<span style={{ fontSize: 10, fontWeight: 500, opacity: 0.8 }}>{k ? `${fmtInt(k)} kcal` : fasted(m) ? 'Fasting' : '–'}</span>
              </button>
            );
          })}
        </div>
        <label className="search" ref={searchRef}>
          <Icon name="search" size={18} color="var(--mut)" />
          <input aria-label="Search food" placeholder={`Add to ${meal.toLowerCase()}: dosa, biryani…`} value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" />
          {q && <button type="button" className="x" aria-label="Clear search" onClick={() => setQ('')}>×</button>}
        </label>

        {!q && repeat && mealItems(meal).length === 0 && (
          <button type="button" onClick={repeatMeal} className="row" style={{ width: '100%', textAlign: 'left', background: 'var(--soft)', border: 0, borderRadius: 12, padding: '10px 12px', cursor: 'pointer', color: 'var(--brInk)', gap: 10 }}>
            <Icon name="plus" size={18} color="var(--brInk)" />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>Same as {repeat.label}'s {meal.toLowerCase()}</span>
              <span style={{ display: 'block', fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{repeat.items.map((f) => f.n).join(', ')} · {fmtInt(kcalOf(repeat.items))} kcal</span>
            </span>
          </button>
        )}

        {!q && usual.length > 0 && <p className="lbl sm">{usual[0].atMeal ? `Your usual ${meal.toLowerCase()}` : meal === 'Snacks' ? 'Common snacks' : 'Your frequent foods'}</p>}
        {showList.map((f) => (
          <div key={f.n + (f.custom ? 'c' : '')} className="row" style={{ padding: '2px 0' }}>
            <button type="button" onClick={() => add(f)} style={{ flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 0, padding: '4px 0', color: 'inherit', cursor: 'pointer' }}>
              <p style={{ fontSize: 14, fontWeight: 600 }}>{f.n}{f.custom && <span className="sub"> · yours</span>}</p>
              <p className="sub" style={{ marginTop: 1 }}>{f.portion} · {f.k} kcal · {f.p} g protein</p>
            </button>
            <button type="button" onClick={() => add(f)} aria-label={`Add ${f.n} to ${meal}`} style={{ width: 40, height: 40, borderRadius: 20, border: '1.5px solid var(--br)', background: 'var(--card)', color: 'var(--br)', fontSize: 22, fontWeight: 600, cursor: 'pointer', flex: 'none' }}>+</button>
          </div>
        ))}
        {q && results.length === 0 && <p className="empty" style={{ padding: '4px 0' }}>No match for “{q}”. Add it as your own food below.</p>}
        <div className="between" style={{ alignItems: 'center' }}>
          <button type="button" className="link" onClick={() => setCustom(blank(q))}>+ {q ? `Add “${q}” as your own` : 'Add your own food'}</button>
          {state.customFoods.length > 0 && <button type="button" className="link" onClick={() => setMine(true)}>My foods ({state.customFoods.length})</button>}
        </div>
      </div>

      <div className="card list">
        {MEALS.map((m) => {
          const items = mealItems(m);
          return (
            <div key={m} style={{ padding: '10px 0', borderBottom: m === 'Dinner' ? 0 : '1px solid var(--line)' }}>
              <div className="between" style={{ alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{m} <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--mut)' }}>· {fmtInt(kcalOf(items))} kcal</span></span>
                <button type="button" className="link" style={{ padding: '2px 0' }} onClick={() => pickMeal(m)}>+ Add</button>
              </div>
              {items.length === 0 && <p className="sub" style={{ marginTop: 3 }}>{fasted(m) ? 'Fasting, so it does not count as a missing meal' : 'Nothing yet'}</p>}
              {items.map((f) => (
                <div key={f.id} className="row" style={{ marginTop: 6, gap: 6 }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: 'var(--ink2)' }}>{f.n} <span className="mut">· {Math.round(f.k * f.qty)} kcal</span></span>
                  <button type="button" className="opt" style={{ width: 30, height: 28 }} aria-label={`Less ${f.n}`} disabled={f.qty <= 0.5} onClick={() => setFoodQty(f.id, Math.round((f.qty - 0.5) * 10) / 10)}>−</button>
                  <span style={{ width: 30, textAlign: 'center', fontSize: 13, fontWeight: 700 }}>{f.qty === 0.5 ? '½' : f.qty}×</span>
                  <button type="button" className="opt" style={{ width: 30, height: 28 }} aria-label={`More ${f.n}`} onClick={() => setFoodQty(f.id, f.qty + 0.5)}>+</button>
                  <button type="button" className="x" aria-label={`Remove ${f.n}`} onClick={() => removeFood(f.id)}>×</button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <TryFasting />
      <p className="sub">Calories are typical home-style portions. Restaurant food often has 20 to 30% more oil.</p>

      {mine && !custom && (
        <Sheet title="My foods" onClose={() => setMine(false)}>
          <p className="sub">Tap a food to fix its calories or macros. Meals you already logged keep their old values.</p>
          <div className="list">
            {state.customFoods.map((f) => (
              <div key={f.n} className="li">
                <button type="button" onClick={() => setCustom({ ...f, was: f.n })} style={{ flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer' }}>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>{f.n}</p>
                  <p className={macrosMissing(f) || !f.c || !f.f ? 'sub warn-t' : 'sub'} style={{ marginTop: 1 }}>{f.k} kcal · P {f.p} · C {f.c} · F {f.f}{macrosMissing(f) || !f.c || !f.f ? ' · add macros' : ''}</p>
                </button>
                <button type="button" className="x" aria-label={`Delete ${f.n}`} onClick={() => removeCustomFood(f.n)}>×</button>
              </div>
            ))}
          </div>
        </Sheet>
      )}

      {custom && (
        <Sheet title={custom.was !== undefined ? 'Edit your food' : 'Add your own food'} onClose={() => setCustom(null)}>
          <label className="field">Name<input value={custom.n} onChange={(e) => setCustom({ ...custom, n: e.target.value })} placeholder="Amma's upma" /></label>
          <label className="field">Portion<input value={custom.portion} onChange={(e) => setCustom({ ...custom, portion: e.target.value })} /></label>
          <div className="grid2">
            {[['k', 'Calories (kcal)'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fat (g)']].map(([k, l]) => (
              <label key={k} className="field">{l}<input inputMode="decimal" value={custom[k]} onChange={(e) => setCustom({ ...custom, [k]: e.target.value.replace(/[^\d.]/g, '') })} /></label>
            ))}
          </div>
          {!!custom.k && (+custom.p || 0) + (+custom.c || 0) + (+custom.f || 0) > 0 && (
            <p className="sub">Macros add up to about {Math.round((+custom.p || 0) * 4 + (+custom.c || 0) * 4 + (+custom.f || 0) * 9)} kcal.</p>
          )}
          {custom.was === undefined && (
            <div className="row" style={{ gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 14, fontWeight: 600 }}>Add to my food list</p>
                <p className="sub" style={{ marginTop: 1 }}>{custom.keep ? 'Shows up in search next time' : 'Only logs it for this meal'}</p>
              </div>
              <Toggle label="Add to my food list" on={custom.keep} onChange={(keep) => setCustom({ ...custom, keep })} />
            </div>
          )}
          <button type="button" className="btn block" disabled={!custom.n.trim() || !custom.k} onClick={saveCustom}>
            {custom.was !== undefined ? 'Save changes' : `${custom.keep ? 'Save and add' : 'Add'} to ${meal.toLowerCase()}`}
          </button>
        </Sheet>
      )}
    </div>
  );
}
