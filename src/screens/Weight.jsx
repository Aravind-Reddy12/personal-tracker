import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { latestWeight } from '../lib/calc.js';
import { fmtDay, noPlanReason, projection, sortedWeights, weightGoal } from '../lib/energy.js';
import { WEEKDAYS, addDays, fmtInt, parseKey, weekdayShort } from '../lib/time.js';
import { CardTitle, Header, useToast } from '../ui.jsx';

const DAY = 86400000;

function Chart({ list, target, today }) {
  const from = Math.min(+parseKey(list[0].date), +parseKey(today) - 7 * DAY);
  const kgs = [...list.map((w) => w.kg), ...(target ? [target] : [])];
  const lo = Math.min(...kgs);
  const hi = Math.max(lo + 1, ...kgs);
  const X = (d) => 36 + ((parseKey(d) - from) / (parseKey(today) - from)) * 276;
  const Y = (v) => 96 - ((v - lo) / (hi - lo)) * 80;
  return (
    <svg viewBox="0 0 318 124" width="100%" role="img" aria-label={list.map((w) => `${fmtDay(w.date, today)} ${w.kg} kg`).join(', ')} style={{ display: 'block' }}>
      <path d={`M36 ${Y(hi)}H318`} stroke="var(--line)" />
      <g fontSize="11" fontWeight="600" fill="var(--mut)">
        <text x="0" y={Y(hi) + 4}>{hi}</text>
        <text x="0" y={Y(lo) + 4}>{lo}</text>
        <text x="36" y="118">{fmtDay(from === +parseKey(list[0].date) ? list[0].date : addDays(today, -7), today)}</text>
        <text x="318" y="118" textAnchor="end">Today</text>
        {target && <text x="318" y={Y(target) - 6} textAnchor="end">Target</text>}
      </g>
      {target && <path d={`M36 ${Y(target)}H318`} stroke="var(--mut)" strokeWidth="1.5" strokeDasharray="4 4" />}
      <path d={list.map((w, i) => `${i ? 'L' : 'M'}${X(w.date)} ${Y(w.kg)}`).join('')} fill="none" stroke="var(--acc)" strokeWidth="2" strokeLinejoin="round" />
      {list.map((w) => <circle key={w.date} cx={X(w.date)} cy={Y(w.kg)} r="4.5" fill="var(--acc)" stroke="var(--card)" strokeWidth="1.5"><title>{`${fmtDay(w.date, today)}: ${w.kg} kg`}</title></circle>)}
    </svg>
  );
}

/** Weigh-ins: log a weight for any day, fix or delete old ones, and pick a weekly weigh-in day. */
export default function Weight() {
  const { state, today: viewed, realToday: today, setWeight, removeWeight, setProfile } = useStore();
  const toast = useToast();
  const at = (d) => state.weights.find((w) => w.date === d)?.kg;
  const [date, setDate] = useState(viewed);
  const [kg, setKg] = useState(() => (at(viewed) ?? latestWeight(state, viewed)).toFixed(1));
  const list = sortedWeights(state, today);
  const last = list[list.length - 1];
  const goal = weightGoal(state);
  const why = noPlanReason(state, today);
  const p = projection(state, today);
  const day = state.profile.weighDay === undefined ? 6 : state.profile.weighDay;
  const num = parseFloat(kg);
  const ok = num >= 25 && num <= 300;

  function pick(d) {
    if (!d || d > today) return;
    setDate(d);
    setKg((at(d) ?? latestWeight(state, d)).toFixed(1));
  }
  function save() {
    setWeight(num, date);
    setKg(num.toFixed(1));
    toast({ title: 'Weight saved', text: `${num.toFixed(1)} kg on ${fmtDay(date, today)}`, icon: 'target', key: 'weight' });
  }
  function del(w) {
    removeWeight(w.date);
    toast({ title: 'Weigh-in deleted', text: `${w.kg.toFixed(1)} kg on ${fmtDay(w.date, today)}`, icon: 'target', key: 'weight', action: { label: 'Undo', run: () => setWeight(w.kg, w.date) } });
  }
  const step = (n) => setKg(((ok ? num : latestWeight(state, date)) + n).toFixed(1));

  return (
    <div className="page">
      <Header back eyebrow="Weigh-ins" title="Weight" />

      <div className="card stack">
        <div className="grid2">
          <label className="field">Day<input type="date" value={date} max={today} onChange={(e) => pick(e.target.value)} /></label>
          <div className="field">Weight (kg)
            <div className="stepper">
              <button type="button" aria-label="Lower weight" onClick={() => step(-0.1)}>−</button>
              <input inputMode="decimal" aria-label="Weight in kg" value={kg} onFocus={(e) => e.target.select()} onChange={(e) => setKg(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} />
              <button type="button" aria-label="Raise weight" onClick={() => step(0.1)}>+</button>
            </div>
          </div>
        </div>
        <div className="grid3">
          {[0, 1, 7].map((n) => {
            const d = addDays(today, -n);
            return <button key={n} type="button" className={`seg${date === d ? ' on' : ''}`} aria-pressed={date === d} onClick={() => pick(d)}>{['Today', 'Yesterday'][n] || 'A week ago'}</button>;
          })}
        </div>
        <button type="button" className="btn block" style={{ borderRadius: 24 }} disabled={!ok} onClick={save}>{at(date) !== undefined ? 'Update' : 'Save for'} {fmtDay(date, today)}</button>
      </div>

      <div className="card stack">
        {goal && !why && p.plan ? (
          <a href="#/goal-date" style={{ textDecoration: 'none', color: 'var(--ink)' }}>
            <div className="between"><p className="lbl">{goal.target} kg around</p><span className="sub">at {fmtInt(p.pace)} kcal a day</span></div>
            <p className="big" style={{ fontSize: 30, lineHeight: 1.2 }}>{fmtDay(p.plan.date)}</p>
          </a>
        ) : <a href="#/goal-date" className="link">{goal ? 'See your goal' : 'Set a target weight'}</a>}
        {last ? <p className="sub" style={{ fontSize: 13 }}>Based on your latest weigh-in, {last.kg.toFixed(1)} kg on {fmtDay(last.date, today)}</p> : <p className="empty" style={{ padding: 0 }}>No weigh-ins yet. Save one above.</p>}
        {last && <Chart list={list} target={goal?.target} today={today} />}
      </div>

      {last && (
        <div className="card">
          <div className="between"><CardTitle icon="pen">All weigh-ins</CardTitle><span className="sub">tap one to fix it</span></div>
          {[...list].reverse().map((w, i, all) => {
            const prev = all[i + 1];
            const d = prev ? Math.round((w.kg - prev.kg) * 10) / 10 : null;
            return (
              <div key={w.date} className="li" style={{ padding: 0, gap: 4 }}>
                <button type="button" onClick={() => { pick(w.date); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ flex: 1, minHeight: 48, display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 0, padding: 0, color: 'inherit', fontSize: 14, fontWeight: 600, textAlign: 'left', cursor: 'pointer' }}>
                  <span style={{ flex: 1 }}>{weekdayShort(w.date)} {fmtDay(w.date, today)}</span>
                  <span className="sub">{d === null ? 'start' : d === 0 ? 'same' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`}</span>
                  <span style={{ fontWeight: 800 }}>{w.kg.toFixed(1)} kg</span>
                </button>
                <button type="button" className="x" aria-label={`Delete weigh-in for ${fmtDay(w.date, today)}`} onClick={() => del(w)}>×</button>
              </div>
            );
          })}
          <p className="sub" style={{ paddingTop: 10 }}>One weight per day. Saving the same day again replaces it.</p>
        </div>
      )}

      <div className="card stack">
        <CardTitle icon="bell">Weekly weigh-in day</CardTitle>
        <div className="grid7" style={{ gap: 4 }}>
          {WEEKDAYS.map((d, i) => <button key={d} type="button" className={`seg${day === i ? ' on' : ''}`} style={{ height: 44, fontSize: 12, padding: 0 }} aria-pressed={day === i} onClick={() => setProfile({ weighDay: day === i ? null : i })}>{d}</button>)}
        </div>
        <p className="sub">{day === null ? 'Reminders are off. Pick a day to turn them on.' : 'Today shows a reminder on this day, or when a week has passed. Tap the day again to turn it off.'} Mornings before breakfast compare best.</p>
      </div>
    </div>
  );
}
