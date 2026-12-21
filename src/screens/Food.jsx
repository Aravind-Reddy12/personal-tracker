import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { dayFood, targets } from '../lib/calc.js';
import { searchFoods } from '../lib/foods.js';
import { fmtInt, nowTime, toMin } from '../lib/time.js';
import { Bar, DayBar, Header, Icon, Sheet, useToast } from '../ui.jsx';

const MEALS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

function mealForNow() {
  const m = toMin(nowTime());
  if (m < 11 * 60) return 'Breakfast';
  if (m < 16 * 60) return 'Lunch';
  if (m < 19 * 60 + 30) return 'Snacks';
  return 'Dinner';
}

export default function Food() {
  const { state, today, addFood, setFoodQty, addCustomFood } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [meal, setMeal] = useState(mealForNow);
  const [custom, setCustom] = useState(null);
  const t = targets(state);
  const day = dayFood(state, today);
  const results = searchFoods(q, state.customFoods).slice(0, 8);
  const recent = !q ? [...new Map([...state.foods].reverse().map((f) => [f.n, f])).values()].slice(0, 5) : [];
  const over = day.k > t.kcal;

  function add(f) {
    const { id, date, time, qty, meal: _m, ...food } = f;
    addFood({ ...food, meal });
    toast({ title: `Added to ${meal.toLowerCase()}`, text: `${f.n}, ${f.k} kcal`, icon: 'food', key: 'food' });
  }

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
            <div key={l}><p className="lbl sm">{l}</p><p style={{ marginTop: 2, fontSize: 15, fontWeight: 700 }}>{Math.round(v)} <span style={{ fontWeight: 500, color: 'var(--mut)' }}>/ {goal} g</span></p></div>
          ))}
        </div>
      </div>

      <div className="card stack" style={{ padding: '12px 16px', gap: 8 }}>
        <div className="grid7" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
          {MEALS.map((m) => <button key={m} type="button" className={`seg${meal === m ? ' on' : ''}`} aria-pressed={meal === m} onClick={() => setMeal(m)} style={{ height: 36, fontSize: 12 }}>{m}</button>)}
        </div>
        <label className="search">
          <Icon name="search" size={18} color="var(--mut)" />
          <input aria-label="Search food" placeholder="Search: dosa, biryani, roti…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button type="button" className="x" aria-label="Clear search" onClick={() => setQ('')}>×</button>}
        </label>
        {!q && recent.length > 0 && <p className="lbl sm" style={{ marginTop: 4 }}>Recent</p>}
        {(q ? results : recent).map((f) => (
          <div key={f.n + (f.custom ? 'c' : '')} className="row" style={{ padding: '6px 0' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 14, fontWeight: 600 }}>{f.n}{f.custom && <span className="sub"> · yours</span>}</p>
              <p className="sub" style={{ marginTop: 1 }}>{f.portion} · {f.k} kcal · {f.p} g protein</p>
            </div>
            <button type="button" onClick={() => add(f)} aria-label={`Add ${f.n} to ${meal}`} style={{ width: 44, height: 44, borderRadius: 22, border: '1.5px solid var(--acc)', background: 'var(--card)', color: 'var(--acc)', fontSize: 22, fontWeight: 600, cursor: 'pointer', flex: 'none' }}>+</button>
          </div>
        ))}
        {q && results.length === 0 && <p className="empty">No match for “{q}”.</p>}
        <button type="button" className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setCustom({ n: q, portion: '1 serving', k: '', p: '', c: '', f: '' })}>+ Add your own food</button>
      </div>

      <div className="card list">
        {MEALS.map((m) => {
          const items = day.items.filter((f) => f.meal === m);
          const k = items.reduce((a, f) => a + f.k * f.qty, 0);
          return (
            <div key={m} style={{ padding: '10px 0', borderBottom: m === 'Dinner' ? 0 : '1px solid var(--line)' }}>
              <div className="between">
                <span style={{ fontSize: 14, fontWeight: 700 }}>{m}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--mut)' }}>{fmtInt(k)} kcal</span>
              </div>
              {items.length === 0 && <p className="sub" style={{ marginTop: 3 }}>Nothing yet</p>}
              {items.map((f) => (
                <div key={f.id} className="row" style={{ marginTop: 4, gap: 6 }}>
                  <span style={{ flex: 1, fontSize: 13, color: 'var(--ink2)' }}>{f.n} <span className="mut">· {Math.round(f.k * f.qty)} kcal</span></span>
                  <button type="button" className="opt" style={{ width: 30, height: 28 }} aria-label={`Less ${f.n}`} onClick={() => setFoodQty(f.id, Math.round((f.qty - 0.5) * 10) / 10)}>−</button>
                  <span style={{ width: 28, textAlign: 'center', fontSize: 13, fontWeight: 700 }}>{f.qty}</span>
                  <button type="button" className="opt" style={{ width: 30, height: 28 }} aria-label={`More ${f.n}`} onClick={() => setFoodQty(f.id, f.qty + 0.5)}>+</button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <p className="sub">Calories are typical home-style portions. Restaurant food often has 20 to 30% more oil.</p>

      {custom && (
        <Sheet title="Add your own food" onClose={() => setCustom(null)}>
          <label className="field">Name<input value={custom.n} onChange={(e) => setCustom({ ...custom, n: e.target.value })} placeholder="Amma's upma" /></label>
          <label className="field">Portion<input value={custom.portion} onChange={(e) => setCustom({ ...custom, portion: e.target.value })} /></label>
          <div className="grid2">
            {[['k', 'Calories (kcal)'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fat (g)']].map(([k, l]) => (
              <label key={k} className="field">{l}<input inputMode="decimal" value={custom[k]} onChange={(e) => setCustom({ ...custom, [k]: e.target.value.replace(/[^\d.]/g, '') })} /></label>
            ))}
          </div>
          <button type="button" className="btn block" disabled={!custom.n.trim() || !custom.k}
            onClick={() => {
              const f = { n: custom.n.trim(), portion: custom.portion || '1 serving', k: +custom.k || 0, p: +custom.p || 0, c: +custom.c || 0, f: +custom.f || 0 };
              addCustomFood(f);
              add({ ...f, custom: true });
              setCustom(null);
              setQ('');
            }}>Save and add to {meal.toLowerCase()}</button>
        </Sheet>
      )}
    </div>
  );
}
