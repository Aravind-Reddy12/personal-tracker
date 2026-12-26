import { useRef, useState } from 'react';
import { demoState, useStore } from '../lib/store.jsx';
import { ACTIVITIES, BODY_LOW, MIND_HIGH, bmi, bmiBand, latestWeight, targets } from '../lib/calc.js';
import { ageOn } from '../lib/energy.js';
import { GOAL_KINDS, goalProgress, goalTitle } from '../lib/insights.js';
import { addDays, fmtDur, parseKey } from '../lib/time.js';
import { PreviewButton } from '../LookPreview.jsx';
import { Bar, Icon, LinkRow, Sheet, Toggle, useToast } from '../ui.jsx';

const DEFAULTS = { weight: 68, activity: 3, sleep: 450, gaming: 120, protein: 110, kcal: 2200 };

function GoalSheet({ goal, onSave, onDelete, onClose }) {
  const [g, setG] = useState(goal);
  const minutes = g.kind === 'sleep' || g.kind === 'gaming';
  return (
    <Sheet title={goal.id ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <label className="field">Type
        <select value={g.kind} disabled={!!goal.id} onChange={(e) => setG({ kind: e.target.value, target: DEFAULTS[e.target.value], activity: 'Badminton' })}>
          {Object.entries(GOAL_KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </label>
      {g.kind === 'activity' && (
        <label className="field">Activity
          <select value={g.activity} onChange={(e) => setG({ ...g, activity: e.target.value })}>
            {Object.keys(ACTIVITIES).map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
      )}
      <div className="grid2">
        <label className="field">{minutes ? 'Hours' : `Target (${GOAL_KINDS[g.kind].unit})`}
          <input inputMode="decimal" value={minutes ? +(g.target / 60).toFixed(2) : g.target}
            onChange={(e) => { const v = parseFloat(e.target.value.replace(/[^\d.]/g, '')) || 0; setG({ ...g, target: minutes ? Math.round(v * 60) : v }); }} />
        </label>
        {g.kind === 'weight' && <label className="field">By (optional)<input value={g.by || ''} placeholder="March" onChange={(e) => setG({ ...g, by: e.target.value })} /></label>}
        {minutes && <div className="field">That is<span style={{ height: 44, display: 'flex', alignItems: 'center', fontSize: 16, color: 'var(--ink)' }}>{fmtDur(g.target)}</span></div>}
      </div>
      <p className="big" style={{ fontSize: 15 }}>{goalTitle(g)}</p>
      <button type="button" className="btn block" disabled={!g.target} onClick={() => { onSave(g); onClose(); }}>Save goal</button>
      {goal.id && <button type="button" className="btn block danger" onClick={() => { onDelete(goal.id); onClose(); }}>Delete goal</button>}
    </Sheet>
  );
}

export default function Goals({ setThemePref, setPreview, startTour }) {
  const store = useStore();
  const { state, realToday: today, setProfile, saveGoal, removeGoal } = store;
  const toast = useToast();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSample, setConfirmSample] = useState(false);
  const daysLogged = new Set([...state.foods, ...state.sleeps, ...state.activities].map((x) => x.date)).size;
  const lastBackup = state.profile.lastBackup;
  const sinceBackup = lastBackup ? Math.round((parseKey(today) - parseKey(lastBackup)) / 86400000) : null;
  const kg = latestWeight(state, today);
  const b = bmi(kg, state.profile.heightCm);
  const band = bmiBand(b);
  const age = ageOn(state.profile.birth, today);
  const t = targets(state);

  const month = addDays(today, -30);
  const older = [...state.weights].filter((w) => w.date <= month).sort((a, c) => c.date.localeCompare(a.date))[0]
    || [...state.weights].sort((a, c) => a.date.localeCompare(c.date))[0];
  const trend = older ? kg - older.kg : 0;

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tracker-backup-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setProfile({ lastBackup: today });
    toast({ title: 'Backup saved', text: 'Keep it somewhere safe, like Google Drive', icon: 'gear' });
  }

  function importData(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const data = JSON.parse(txt);
        if (!data || data.version !== 1) throw new Error('bad');
        store.replaceAll(data);
        toast({ title: 'Backup restored', icon: 'gear' });
      } catch {
        toast({ title: 'That file is not a tracker backup', icon: 'gear' });
      }
    });
    e.target.value = '';
  }

  return (
    <div className="page">
      <div className="row">
        <a href="#/" className="icon-btn" aria-label="Back to Today"><Icon name="back" /></a>
        <div><p className="lbl">Profile</p><h1 className="big h1" style={{ marginTop: 2 }}>Goals &amp; BMI</h1></div>
        <a href="#/work" className="icon-btn" aria-label="Work settings" style={{ marginLeft: 'auto' }}><Icon name="bag" color="var(--br)" /></a>
      </div>

      <div className="card stack">
        <div className="between" style={{ alignItems: 'flex-start' }}>
          <div>
            <p className="lbl">BMI</p>
            <p className="big" style={{ fontSize: 36, marginTop: 2 }}>{b.toFixed(1)} <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0, color: band === 'Healthy' ? 'var(--accInk)' : 'var(--warnInk)' }}>{band}</span></p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p className="lbl">30-day trend</p>
            <p style={{ marginTop: 4, fontSize: 15, fontWeight: 700, color: 'var(--accInk)' }}>{trend === 0 ? 'Steady' : `${trend > 0 ? '+' : '−'}${Math.abs(trend).toFixed(1)} kg`}</p>
          </div>
        </div>
        <div>
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '18.5fr 6.5fr 5fr 10fr', gap: 2, height: 10 }}>
            <div style={{ background: 'var(--b1)', borderRadius: '5px 0 0 5px' }} />
            <div style={{ background: 'var(--acc)' }} />
            <div style={{ background: 'var(--b3)' }} />
            <div style={{ background: 'var(--b4)', borderRadius: '0 5px 5px 0' }} />
            <div style={{ position: 'absolute', top: -5, left: `${Math.min(100, (b / 40) * 100)}%`, width: 4, height: 20, marginLeft: -2, borderRadius: 2, background: 'var(--ink)', transition: 'left .3s' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '18.5fr 6.5fr 5fr 10fr', gap: 2, marginTop: 6, fontSize: 11, color: 'var(--mut)' }}>
            <span>Under</span><span>Healthy</span><span>Over</span><span style={{ textAlign: 'right' }}>Obese 30+</span>
          </div>
        </div>
        <LinkRow href="#/weight" title={`Weight: ${kg.toFixed(1)} kg`} text="Log a weight for any day" />
        <LinkRow href="#/goal-date" title="Goal date" text="Your deficit plan and when you reach your target" />
        <LinkRow href="#/details" title="Your details" text={`${state.profile.heightCm} cm${age === null ? ', add your age' : `, age ${age}`}${state.profile.sex ? '' : ', sex not set'}`} />
      </div>

      <div className="between" style={{ alignItems: 'center' }}>
        <p className="lbl">My goals</p>
        <button type="button" className="btn ghost sm" onClick={() => setEditing({ kind: 'weight', target: 68 })}>+ New goal</button>
      </div>
      <div className="card list">
        {state.goals.length === 0 && <p className="empty">No goals yet. Add one to track it here.</p>}
        {state.goals.map((g, i) => {
          const pr = goalProgress(state, g, today);
          return (
            <button key={g.id} type="button" onClick={() => setEditing(g)} style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', padding: '11px 0', background: 'none', border: 0, borderBottom: i === state.goals.length - 1 ? 0 : '1px solid var(--line)', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
              <div className="between" style={{ width: '100%' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{goalTitle(g)}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: pr.ok === true ? 'var(--accInk)' : pr.ok === false ? 'var(--warnInk)' : 'var(--mut)' }}>{pr.st}</span>
              </div>
              <div style={{ width: '100%' }}><Bar pct={pr.pct} color={pr.ok === false ? 'var(--warn)' : undefined} /></div>
            </button>
          );
        })}
      </div>

      <p className="lbl" style={{ marginTop: 8 }}>Settings &amp; data</p>
      <button type="button" className="card row" onClick={startTour} style={{ width: '100%', gap: 12, border: 0, color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
        <span className="tile-ic"><Icon name="compass" size={20} /></span>
        <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>App tour</span><span className="sub">See where everything is and where to log</span></span>
        <Icon name="chev" size={18} color="var(--mut)" />
      </button>
      <div className="card stack">
        <label className="field">Your name<input value={state.profile.name} onChange={(e) => setProfile({ name: e.target.value })} /></label>
        <div className="field">Theme
          <div className="grid3" style={{ gap: 6 }}>
            {[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => (
              <button key={v} type="button" className={`seg${state.profile.theme === v ? ' on' : ''}`} aria-pressed={state.profile.theme === v} onClick={() => setThemePref(v)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><p style={{ fontSize: 14, fontWeight: 600 }}>Looks that follow your scores</p><p className="sub">The app changes when Mind is {MIND_HIGH} or more, or Body is under {BODY_LOW}. Other days get a quiet forest.</p></div>
          <Toggle label="Looks that follow your scores" on={state.profile.looks !== false} onChange={(v) => setProfile({ looks: v })} />
        </div>
        <PreviewButton setPreview={setPreview} />
        <div className="grid2">
          <label className="field">Carbs target (g)<input inputMode="numeric" value={t.carbs} onChange={(e) => setProfile({ targets: { ...state.profile.targets, carbs: parseInt(e.target.value, 10) || 0 } })} /></label>
          <label className="field">Fat target (g)<input inputMode="numeric" value={t.fat} onChange={(e) => setProfile({ targets: { ...state.profile.targets, fat: parseInt(e.target.value, 10) || 0 } })} /></label>
        </div>
        <p className="sub">Protein, sleep and gaming targets come from your goals above. Calories follow your deficit plan unless you add a calorie goal.</p>
        <p className={sinceBackup === null || sinceBackup > 7 ? 'sub warn-t' : 'sub'}>Your data lives only on this device. {sinceBackup === null ? 'No backup yet from this app.' : sinceBackup === 0 ? 'Last backup: today.' : `Last backup: ${sinceBackup} day${sinceBackup > 1 ? 's' : ''} ago.`} Export one every week or so.</p>
        <div className="grid2">
          <button type="button" className="btn ghost" onClick={exportData}>Export backup</button>
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="vh" onChange={importData} tabIndex={-1} aria-hidden="true" />
        </div>
        <div className="grid2">
          {daysLogged >= 3 && !confirmSample
            ? <button type="button" className="btn ghost" onClick={() => setConfirmSample(true)}>Load sample data</button>
            : <button type="button" className={daysLogged >= 3 ? 'btn danger' : 'btn ghost'} onClick={() => { store.replaceAll(demoState(state)); toast({ title: 'Sample week loaded', text: 'Two weeks of example data', icon: 'chart' }); window.location.hash = '#/'; }}>{daysLogged >= 3 ? 'Replaces your data. Tap again' : 'Load sample data'}</button>}
          {confirmReset
            ? <button type="button" className="btn danger" onClick={() => { store.reset(); setConfirmReset(false); window.location.hash = '#/'; }}>Tap again to erase</button>
            : <button type="button" className="btn ghost" style={{ color: 'var(--warnInk)', borderColor: 'var(--warn)' }} onClick={() => setConfirmReset(true)}>Erase all data</button>}
        </div>
      </div>

      {editing && <GoalSheet goal={editing} onSave={saveGoal} onDelete={removeGoal} onClose={() => setEditing(null)} />}
    </div>
  );
}
